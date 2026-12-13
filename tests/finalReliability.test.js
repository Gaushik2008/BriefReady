import { describe, expect, it } from 'vitest';
import { analyseFast } from '../src/engine/analyse.js';
import { labelRequest } from '../src/engine/labeller.js';
import { applyReply, auditTrail, createLoop, currentRows, toggleChange } from '../src/engine/replyLoop.js';
import { classifyScope } from '../src/engine/scopeCreep.js';

const row = (rows, id) => rows.find((entry) => entry.id === id);

describe('Round 2 final classification regressions', () => {
  it('does not treat website performance speed as delivery timing', () => {
    const result = labelRequest('Make my site look better and faster.', [
      { decision: 'deadline', status: 'unclear', quote: 'faster', source: 'llm' },
    ]);

    expect(row(result.rows, 'deadline')).toMatchObject({ status: 'missing', quote: null });
    expect(result.droppedCount).toBe(1);
  });

  it('still recognizes an explicitly faster delivery as an unclear deadline', () => {
    const result = labelRequest('Can we finish faster?', [
      { decision: 'deadline', status: 'unclear', quote: 'finish faster', source: 'llm' },
    ]);

    expect(row(result.rows, 'deadline')).toMatchObject({ status: 'unclear', quote: 'finish faster' });
  });

  it('replaces an old confirmed budget with an explicit unclear revision and undo restores it', () => {
    const original = 'Budget is ₹50,000.';
    const initialRows = labelRequest(original, []).rows;
    const loop0 = createLoop(initialRows, original);
    const replyText = 'Actually, the budget is flexible.';
    const replyRows = analyseFast(replyText).rows;
    const loop1 = applyReply(loop0, replyText, replyRows);

    expect(row(currentRows(loop1), 'budget')).toMatchObject({ status: 'unclear', quote: expect.stringContaining('flexible') });
    expect(loop1.changes.find((change) => change.decision === 'budget')).toMatchObject({ kind: 'changed', cue: 'Actually' });
    expect(auditTrail(loop1).some((entry) => /Budget: Confirmed → Unclear/.test(entry.text) && /flexible/i.test(entry.quote))).toBe(true);

    const change = loop1.changes.find((entry) => entry.decision === 'budget');
    expect(row(currentRows(toggleChange(loop1, change.id)), 'budget')).toMatchObject({ status: 'confirmed', quote: expect.stringContaining('₹50,000') });
  });

  it('treats “not only” as additive while retaining ordinary exclusions', () => {
    const result = classifyScope('Not only payments, but also an admin dashboard.', []);
    expect(result.find((entry) => entry.id === 'payments')?.kind).toBe('new');
    expect(result.find((entry) => entry.id === 'admin')?.kind).toBe('new');
    expect(classifyScope('We do not need payments.', []).find((entry) => entry.id === 'payments')?.kind).toBe('excluded');
  });
});
