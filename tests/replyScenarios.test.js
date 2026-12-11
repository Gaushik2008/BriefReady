import { describe, it, expect } from 'vitest';
import { labelRequest } from '../src/engine/labeller.js';
import { applyReply, auditTrail, createLoop, currentRows, resolveConflict, toggleChange } from '../src/engine/replyLoop.js';
import { detectNewScope } from '../src/engine/scopeCreep.js';

const row = (loop, id) => currentRows(loop).find((r) => r.id === id);
const start = (text) => createLoop(labelRequest(text, []).rows, text);
const reply = (loop, text) => applyReply(loop, text, labelRequest(text, []).rows);

describe('Scenario 4: contradictory timeline', () => {
  const original = 'The website must be completed within two weeks.';

  it('applies a clearly authoritative change, records it, and preserves both statements', () => {
    const loop = reply(start(original), 'Actually, we can deliver it in six weeks.');
    expect(row(loop, 'deadline').quote).toMatch(/six weeks/);
    expect(loop.base.find((r) => r.id === 'deadline').quote).toBe('within two weeks'); // original kept
    expect(loop.original).toBe(original);
    const line = auditTrail(loop).find((t) => t.kind === 'change');
    expect(line.text).toMatch(/Deadline changed from "within two weeks" to "in six weeks"/);
  });

  it('does not silently overwrite when the reply has no clear change marker', () => {
    const loop = reply(start(original), 'We can deliver it in six weeks.');
    expect(row(loop, 'deadline').quote).toBe('within two weeks'); // still the original
    expect(loop.conflicts).toHaveLength(1);
    expect(loop.conflicts[0]).toMatchObject({ previous: 'within two weeks', incoming: 'in six weeks', resolved: null });
    expect(auditTrail(loop).some((t) => t.kind === 'conflict')).toBe(true);
  });

  it('lets the user accept or keep a conflict, and undo an accepted one', () => {
    const base = reply(start(original), 'We can deliver it in six weeks.');
    const id = base.conflicts[0].id;
    const kept = resolveConflict(base, id, 'keep');
    expect(row(kept, 'deadline').quote).toBe('within two weeks');
    expect(kept.conflicts[0].resolved).toBe('keep');

    const accepted = resolveConflict(base, id, 'accept');
    expect(row(accepted, 'deadline').quote).toBe('in six weeks');
    const undone = toggleChange(accepted, accepted.changes.at(-1).id);
    expect(row(undone, 'deadline').quote).toBe('within two weeks');
  });

  it('a repeated identical value is not a conflict', () => {
    const loop = reply(start(original), 'Yes, within two weeks please.');
    expect(loop.conflicts).toHaveLength(0);
  });
});

describe('Scenario 5: scope creep', () => {
  const original = 'Build a portfolio website.';
  const text = 'Also add an admin dashboard, payment integration and an e-commerce store.';

  it('flags the three new features with the client\'s exact words', () => {
    const loop = reply(start(original), text);
    const flagged = loop.replies[0].newScope;
    expect(flagged.map((s) => s.id).sort()).toEqual(['admin', 'payments', 'store']);
    for (const s of flagged) {
      expect(text.includes(s.quote)).toBe(true);
      expect(s.why.length).toBeGreaterThan(10);
    }
  });

  it('shows the new scope in the audit trail', () => {
    const lines = auditTrail(reply(start(original), text)).filter((t) => t.kind === 'scope');
    expect(lines.map((l) => l.text)).toEqual(expect.arrayContaining(['Reply 1 · New scope: Admin dashboard', 'Reply 1 · New scope: Online payments', 'Reply 1 · New scope: E-commerce store']));
  });

  it('does not flag something the original request already asked for', () => {
    expect(detectNewScope('Please add payment as discussed.', ['Build an online store, customers pay online.']).map((s) => s.id)).not.toContain('payments');
  });

  it('does not flag again in a later reply', () => {
    const one = reply(start(original), text);
    const two = reply(one, 'The admin dashboard should be simple.');
    expect(two.replies[1].newScope).toEqual([]);
  });

  it('flags nothing for an ordinary answer', () => {
    expect(detectNewScope('Budget is \u20B915,000 and the site is for my studio.', [original])).toEqual([]);
  });
});
