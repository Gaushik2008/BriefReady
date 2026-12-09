import test from 'node:test';
import assert from 'node:assert/strict';
import { computeRisk } from '../src/lib/risk.js';
import { validateQuote } from '../src/lib/validator.js';
import { buildChecklist } from '../src/lib/checklist.js';

test('worked example on slide 6 scores 80, High', () => {
  const r = computeRisk({ type: 'confirmed', style: 'unclear', deadline: 'unclear' });
  assert.equal(r.total, 15);
  assert.equal(r.weighted, 12);
  assert.equal(r.score, 80);
  assert.equal(r.band, 'High');
});

test('reply loop on slide 10 recalculates 80 -> 40, Medium', () => {
  const r = computeRisk({ type: 'confirmed', style: 'unclear', deadline: 'confirmed', budget: 'confirmed', scope: 'unclear' });
  assert.equal(r.score, 40);
  assert.equal(r.band, 'Medium');
});

test('risk bands', () => {
  const all = (s) => computeRisk(Object.fromEntries(['type', 'style', 'deadline', 'scope', 'budget', 'content', 'audience'].map((k) => [k, s])));
  assert.equal(all('confirmed').score, 0);
  assert.equal(all('confirmed').band, 'Low');
  assert.equal(all('missing').score, 100);
});

const REQ = 'We need an online store for our bakery, launch by 15 March, budget \u20B950,000.';

test('validator: exact, curly quotes, case', () => {
  assert.deepEqual(validateQuote('online store', REQ), { valid: true, match: 'exact' });
  assert.equal(validateQuote('\u201CONLINE STORE\u201D', REQ).valid, true);
  assert.equal(validateQuote('\u20B950000', REQ).valid, true);
});

test('validator: typo is an approximate match at 90%+', () => {
  const r = validateQuote('Build a modern website quikly', 'Build a modern website quickly.');
  assert.deepEqual(r, { valid: true, match: 'approximate' });
});

test('validator: inflection matches by stem', () => {
  assert.equal(validateQuote('payments', 'we want to pay online').valid, true); // pay and payments share a stem
  assert.equal(validateQuote('payments', 'we want a blog').valid, false);
  assert.equal(validateQuote('payments', 'we need to accept payment').valid, true);
  assert.equal(validateQuote('pay', 'need payments').valid, true);
});

test('validator: split phrase, in order, max two fragments', () => {
  assert.equal(validateQuote('launch \u2026 by 15 March', REQ).valid, true);
  assert.equal(validateQuote('by 15 March ... launch', REQ).valid, false);
  assert.equal(validateQuote('a ... b ... c', REQ).valid, false);
});

test('validator: invented requirement is dropped', () => {
  assert.equal(validateQuote('needs a booking system', REQ).valid, false);
});

test('checklist: no quote, no guess', () => {
  const items = [
    { decision: 'type', status: 'confirmed', quote: 'online store' },
    { decision: 'deadline', status: 'confirmed', quote: 'launch by 15 March' },
    { decision: 'budget', status: 'confirmed', quote: '\u20B950,000' },
    { decision: 'scope', status: 'confirmed', quote: 'needs a booking system' }, // invented
  ];
  const { rows, dropped, risk } = buildChecklist(items, REQ);
  assert.equal(dropped.length, 1);
  const by = Object.fromEntries(rows.map((r) => [r.id, r]));
  assert.equal(by.type.status, 'confirmed');
  assert.equal(by.scope.status, 'missing');
  assert.equal(by.scope.text, 'To be confirmed');
  assert.equal(by.scope.quote, null);
  assert.equal(risk.score, 53); // missing: scope 3 + content 2 + audience 2 + style 1 = 8 / 15
});
