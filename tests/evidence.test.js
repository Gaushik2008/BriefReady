import { expect, it } from 'vitest';
import { DECISIONS } from '../src/engine/checklist.js';
import { labelRequest } from '../src/engine/labeller.js';
import { computeRisk, riskBand } from '../src/engine/risk.js';
import { validateQuote } from '../src/engine/validator.js';
import { buildQuestions } from '../src/engine/questions.js';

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
