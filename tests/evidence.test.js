import { expect, it } from 'vitest';
import { DECISIONS } from '../src/engine/checklist.js';
import { labelRequest } from '../src/engine/labeller.js';
import { computeRisk, riskBand } from '../src/engine/risk.js';
import { validateQuote } from '../src/engine/validator.js';
import { buildQuestions } from '../src/engine/questions.js';
import { conflicting, delta } from '../src/engine/facts.js';
import { applyReply, createLoop, currentRows, resolveConflict, toggleChange } from '../src/engine/replyLoop.js';

it.each([
  ['Budget €50.00', '€50,00'],
  ['Budget ₹50,000', '₹50,001'],
  ['Budget -$500', '$500'],
  ['Budget £1,500', '$1,500'],
  ['Launch 03/04/2026', '03-04-2026'],
  ['Need 5 pages', '15 pages'],
  ['We want registration enabled.', 'We want registration disabled'],
  ['Launch after approval by Friday', 'Friday … Launch'],
])('rejects a changed fact in %s', (text, quote) => {
  expect(validateQuote(quote, text).valid).toBe(false);
});

it('returns source wording for Unicode and ordered fragments', () => {
  expect(validateQuote('CAFÉ … by ２０ Jan', 'Cafe\u0301, ready if approved by 20 Jan')).toMatchObject({
    valid: true, quote: 'Cafe\u0301, ready if approved by 20 Jan',
  });
});

it.each([
  ['No budget of $500', 'budget'],
  ['5 or 8 pages', 'scope'],
  ['Budget £750 or USD 1200', 'budget'],
  ['Launch by 12 Mar or by 19 Mar', 'deadline'],
  ['Maintenance for 6 months', 'deadline'],
  ['Design for 02/03/26', 'deadline'],
  ['About 5 screens', 'scope'],
  ['Budget £500 if the grant is approved', 'budget'],
  ['Build 5 pages. Correction: do not build 5 pages', 'scope'],
])('does not confirm ambiguous evidence in %s', (text, id) => {
  expect(labelRequest(text).statuses[id]).not.toBe('confirmed');
});

it('rejects cross-category evidence and retains the source wording', () => {
  const result = labelRequest('Build a LANDING page, budget £1,500.', [
    { decision: 'audience', status: 'confirmed', quote: '£1500' },
    { decision: 'type', status: 'confirmed', quote: 'landing page' },
  ]);
  expect(result.rows.find((row) => row.id === 'type').quote).toBe('LANDING page');
  expect(result.statuses.audience).toBe('missing');
  expect(result.droppedCount).toBe(1);
});

it('keeps seven categories and scores all-confirmed, missing and rounded totals', () => {
  const all = Object.fromEntries(DECISIONS.map(({ id }) => [id, 'confirmed']));
  expect(computeRisk(all)).toMatchObject({ total: 15, score: 0, band: 'Low' });
  expect(computeRisk({ extra: 'confirmed' }).score).toBe(100);
  expect(computeRisk({ ...all, style: 'unclear' }).score).toBe(3);
  expect([30, 31, 60, 61].map((score) => riskBand(score).band)).toEqual(['Low', 'Medium', 'Medium', 'High']);
  expect(buildQuestions(labelRequest('Need 5 screens.').rows).some((question) => question.id === 'scope')).toBe(false);
});

it('recognizes currency changes and compares amounts without mixing units', () => {
  expect(conflicting('budget', 'Budget £500', 'Budget €500')).toBe(true);
  expect(conflicting('budget', 'Budget ₹50k', 'Budget INR 50,000')).toBe(false);
  expect(delta('Budget £500', 'Budget €600')).toBeNull();
  expect(delta('Budget £500', 'Budget £600')).toBe('+£100');
});

it('does not let an older pending reply overwrite a later confirmed update', () => {
  const rows = labelRequest('Budget £500').rows;
  const first = 'Budget £600';
  const second = 'Actually the budget is £700';
  let loop = applyReply(createLoop(rows), first, labelRequest(first).rows);
  const earlier = loop.conflicts[0];
  loop = applyReply(loop, second, labelRequest(second).rows);
  loop = resolveConflict(loop, earlier.id, 'accept');
  expect(loop.conflicts[0].resolved).toBe('superseded');
  expect(currentRows(loop).find(({ id }) => id === 'budget').quote).toContain('£700');
});

it('does not turn a restatement of the same amount into a conflict', () => {
  expect(labelRequest('Budget £1,250. The cap is £1,250.').statuses.budget).toBe('confirmed');
  expect(labelRequest('Finish in 5 working days. That is five days.').statuses.deadline).toBe('confirmed');
});

it('replaying a later correction takes precedence over an older accepted conflict', () => {
  const proposed = 'Budget £600';
  const correction = 'Actually the budget is £700';
  let loop = applyReply(createLoop(labelRequest('Budget £500').rows), proposed, labelRequest(proposed).rows);
  loop = applyReply(loop, correction, labelRequest(correction).rows);
  loop = toggleChange(loop, 'r2-budget');
  loop = resolveConflict(loop, loop.conflicts[0].id, 'accept');
  expect(currentRows(loop).find(({ id }) => id === 'budget').quote).toContain('£600');
  loop = toggleChange(loop, 'r2-budget');
  expect(currentRows(loop).find(({ id }) => id === 'budget').quote).toContain('£700');
});

it('reopens a confirmed deadline when the client explicitly cancels it', () => {
  const rows = labelRequest('Launch by 15 March.').rows;
  const cancellation = 'Actually, the 15 March launch is cancelled.';
  const loop = applyReply(createLoop(rows), cancellation, labelRequest(cancellation).rows);
  const deadline = currentRows(loop).find(({ id }) => id === 'deadline');
  expect(deadline.status).toBe('unclear');
  expect(deadline.quote).toContain('cancelled');
});
