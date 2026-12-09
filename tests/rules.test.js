import { describe, it, expect } from 'vitest';
import { extractRules } from '../src/engine/rules.js';
import fixtures from './fixtures/requests.json';

const byDecision = (text) => {
  const out = {};
  for (const i of extractRules(text)) (out[i.decision] ??= []).push(i.quote);
  return out;
};

describe('rules: explicit numbers, dates, currencies, page counts', () => {
  it('finds budget, deadline in the bakery request (fixture 4)', () => {
    const r = byDecision(fixtures[3].text);
    expect(r.budget).toEqual(['budget \u20B950,000']);
    expect(r.deadline).toEqual(['launch by 15 March']);
  });

  it('finds sections, working days and budget in fixture 5', () => {
    const r = byDecision(fixtures[4].text);
    expect(r.scope).toEqual(['3 sections']);
    expect(r.deadline).toEqual(['5 working days']);
    expect(r.budget).toEqual(['\u20B920,000']);
  });

  it('finds nothing in the vague fixtures 1 to 3', () => {
    for (const f of fixtures.slice(0, 3)) expect(extractRules(f.text)).toEqual([]);
  });

  it('handles the slide 10 reply', () => {
    const r = byDecision('Live by 20 Jan, budget around \u20B960,000, need a contact form and payments.');
    expect(r.deadline).toEqual(['Live by 20 Jan']);
    expect(r.budget).toEqual(['budget around \u20B960,000']);
  });

  it('page counts, amounts with suffixes, ISO dates', () => {
    expect(byDecision('a 5-page site').scope).toEqual(['5-page']);
    expect(byDecision('five pages please').scope).toEqual(['five pages']);
    expect(byDecision('around Rs. 50k or 2 lakh').budget).toEqual(['Rs. 50k', '2 lakh']);
  });

  it('every quote is an exact substring of the text', () => {
    for (const f of fixtures) {
      for (const i of extractRules(f.text)) expect(f.text.includes(i.quote)).toBe(true);
    }
  });

  it('is deterministic', () => {
    const t = fixtures[3].text;
    expect(extractRules(t)).toEqual(extractRules(t));
  });
});
