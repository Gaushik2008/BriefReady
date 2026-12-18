import { labelRequest } from '../src/engine/labeller.js';
import { expect, it } from 'vitest';
import { analyseFast } from '../src/engine/analyse.js';
import { conflicting } from '../src/engine/facts.js';
import { budgetHint } from '../src/engine/budgetHint.js';

const budget = text => analyseFast(text).rows.find(row => row.id === 'budget');

it.each(['Our budget is between £400 and £900', 'Budget is £400–£900'])('preserves the full declared interval: %s', text => {
  const row = budget(text + '.');
  expect(row).toMatchObject({status:'unclear', quote:text});
  expect(budgetHint(row)).toContain('Is £900 the approved spending cap');
  expect(conflicting('budget', text, text.replace('900','950'))).toBe(true);
});

it.each(['Budget is between $900 and $300', 'Budget is between £200 and €500',
  'Budget is $500 or $800', 'Budget is roughly $500 to $800',
  'If approved, budget is between $500 and $800', 'Budget is between $500 and $800, subject to approval',
  'Budget is between $500 and $800. Budget is $1200.'])('does not silently approve %s', text => {
  expect(budget(text).status).not.toBe('confirmed');
});

it('keeps a proposed feature open and preserves the full product name', () => {
  const result = analyseFast('Build a SaaS portal. Add a newsletter signup?');
  expect(result.rows[0].quote).toBe('SaaS portal');
  expect(result.statuses.scope).toBe('unclear');
});

it('qualifies the budget only when the approximation describes the amount', () => {
  expect(budget('Our budget is around €7,000.').status).toBe('unclear');
  expect(budget('Budget roughly USD 500.').status).toBe('unclear');
  expect(budget('Around 5 pages and a budget of £700.').status).toBe('confirmed');
});

it('keeps a missing date missing even when proposed by the provider', () => {
  const quote = 'No delivery date agreed';
  const proposal = { decision:'deadline', status:'unclear', source:'llm', quote };
  expect(labelRequest(quote + '.', [proposal]).statuses.deadline).toBe('missing');
  expect(analyseFast('No delivery date agreed. Launch by 20 May 2027.').statuses.deadline).toBe('confirmed');
});
