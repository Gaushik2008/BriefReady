import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import ReplyLoop from '../src/components/ReplyLoop.jsx';
import { labelRequest } from '../src/engine/labeller.js';
import { applyReply, auditTrail, createLoop, currentRows, statusesOf, toggleChange } from '../src/engine/replyLoop.js';
import { computeRisk } from '../src/engine/risk.js';
import { createBrief, editItem, updateDraft, addManualItem } from '../src/engine/brief.js';

const first = labelRequest('Build a modern website quickly.', [
  { decision: 'type', status: 'confirmed', quote: 'website', source: 'llm' },
  { decision: 'style', status: 'unclear', quote: 'modern', source: 'llm' },
  { decision: 'deadline', status: 'unclear', quote: 'quickly', source: 'llm' },
]);
const reply = 'Live by 20 Jan, budget is ₹60,000, need a contact form and payments.';
const replyRows = labelRequest(reply, [
  { decision: 'scope', status: 'unclear', quote: 'a contact form and payments', source: 'llm' },
]).rows;
const risk = (loop) => computeRisk(statusesOf(currentRows(loop))).score;

describe('reply loop (README section 9 example)', () => {
  const loop0 = createLoop(first.rows);
  const loop1 = applyReply(loop0, reply, replyRows);

  it('starts at risk 80 and moves to 40 after the reply', () => {
    expect(risk(loop0)).toBe(80);
    expect(risk(loop1)).toBe(40);
  });
  it('changes exactly Deadline, Budget and Scope with the stated transitions', () => {
    const t = Object.fromEntries(loop1.changes.map((c) => [c.decision, `${c.before.status}>${c.after.status}`]));
    expect(t).toEqual({ deadline: 'unclear>confirmed', budget: 'missing>confirmed', scope: 'missing>unclear' });
  });
  it('quotes the reply for each change, and the quote is in the reply', () => {
    for (const c of loop1.changes) expect(reply).toContain(c.after.quote);
  });
  it('keeps decisions the reply does not mention', () => {
    const rows = currentRows(loop1);
    expect(rows.find((r) => r.id === 'style')).toMatchObject({ status: 'unclear', quote: 'modern' });
    expect(rows.find((r) => r.id === 'audience').status).toBe('missing');
  });
  it('writes the audit trail in the plan format', () => {
    const lines = auditTrail(loop1).map((t) => t.text);
    expect(lines).toContain('Reply 1 · Deadline: Unclear → Confirmed');
    expect(lines).toContain('Reply 1 · Budget: Missing → Confirmed');
    expect(lines).toContain('Reply 1 · Scope: Missing → Unclear');
    expect(lines).toContain('Reply 1 · Risk score: 80 → 40');
  });
  it('undoes and redoes a single change, recalculating risk', () => {
    const undone = toggleChange(loop1, 'r1-budget');
    expect(currentRows(undone).find((r) => r.id === 'budget').status).toBe('missing');
    expect(risk(undone)).toBe(60);
    expect(auditTrail(undone).at(-1).text).toBe('Reply 1 · Risk score: 80 → 60');
    expect(risk(toggleChange(undone, 'r1-budget'))).toBe(40);
  });
  it('does not mutate the earlier state', () => {
    expect(loop0.changes).toHaveLength(0);
    expect(loop0.replies).toHaveLength(0);
  });
  it('records a reply that changes nothing', () => {
    const loop2 = applyReply(loop1, 'Thanks!', labelRequest('Thanks!', []).rows);
    expect(auditTrail(loop2).map((t) => t.text)).toContain('Reply 2 · No decision changed');
  });
  it('does not record a change when the reply repeats the same status and quote', () => {
    const again = applyReply(loop1, reply, replyRows);
    expect(again.changes).toHaveLength(loop1.changes.length);
  });
});

describe('updateDraft', () => {
  it('keeps edits, ticks and manual lines, and adds newly confirmed lines', () => {
    const loop0 = createLoop(first.rows);
    let brief = createBrief(currentRows(loop0));
    brief = editItem(brief, 'type', 'a modern website');
    brief = addManualItem(brief, 'Hosting', 'own server');
    const loop1 = applyReply(loop0, reply, replyRows);
    const merged = updateDraft({ items: brief, history: new Map() }, currentRows(loop1)).items;
    expect(merged.find((b) => b.id === 'type')).toMatchObject({ text: 'a modern website', edited: true });
    expect(merged.find((b) => b.manual)).toBeTruthy();
    expect(merged.map((b) => b.id)).toEqual(expect.arrayContaining(['deadline', 'budget']));
  });
  it('drops a line when its change is undone', () => {
    const loop1 = applyReply(createLoop(first.rows), reply, replyRows);
    const brief = createBrief(currentRows(loop1));
    const merged = updateDraft({ items: brief, history: new Map() }, currentRows(toggleChange(loop1, 'r1-budget'))).items;
    expect(merged.map((b) => b.id)).not.toContain('budget');
  });
});

describe('ReplyLoop component', () => {
  it('renders the paste box, button and audit trail with Undo', () => {
    const loop1 = applyReply(createLoop(first.rows), reply, replyRows);
    const out = renderToStaticMarkup(<ReplyLoop trail={auditTrail(loop1)} onReply={() => {}} onToggle={() => {}} busy={false} />);
    expect(out).toContain('Update from reply');
    expect(out).toContain('Audit trail');
    expect(out).toContain('Undo');
    expect(out).toContain('Risk score: 80');
  });
});

describe('accessibility and error states', () => {
  it('ReplyLoop shows its own error as an alert next to the box', () => {
    const out = renderToStaticMarkup(<ReplyLoop trail={[]} error="Reply is too long." onReply={() => {}} onToggle={() => {}} busy={false} />);
    expect(out).toContain('role="alert"');
    expect(out).toContain('Reply is too long.');
  });
  it('ReplyLoop shows no alert when there is no error', () => {
    const out = renderToStaticMarkup(<ReplyLoop trail={[]} onReply={() => {}} onToggle={() => {}} busy={false} />);
    expect(out).not.toContain('role="alert"');
  });
  it('undo buttons name the change they undo', () => {
    const loop1 = applyReply(createLoop(first.rows), reply, replyRows);
    const out = renderToStaticMarkup(<ReplyLoop trail={auditTrail(loop1)} onReply={() => {}} onToggle={() => {}} busy={false} />);
    expect(out).toContain('aria-label="Undo: Reply 1');
  });
});

it('keeps an approximate reply in the audit trail without approving the estimate', () => {
  const text = 'Live by 20 Jan, budget around ₹60,000, need a contact form and payments.';
  const loop = applyReply(createLoop(first.rows), text, labelRequest(text).rows);
  expect(currentRows(loop).find(row => row.id === 'budget')).toMatchObject({
    status: 'unclear', quote: 'budget around ₹60,000',
  });
  expect(auditTrail(loop).map(item => item.text)).toContain('Reply 1 · Budget: Missing → Unclear');
});
