import { describe, it, expect } from 'vitest';
import { validateQuote, validateItems, normalise } from '../src/engine/validator.js';
import { extractRules } from '../src/engine/rules.js';
import fixtures from './fixtures/requests.json';

const REQ = fixtures[3].text; // bakery request

describe('validator edge cases (README section 8)', () => {
  it('exact match, case and curly quotes', () => {
    expect(validateQuote('online store', REQ)).toMatchObject({ valid: true, match: 'exact', quote: 'online store' });
    expect(validateQuote('\u201CONLINE   STORE\u201D', REQ).valid).toBe(true);
    expect(validateQuote('\u20B950000', REQ).valid).toBe(true);
  });
  it('does not treat misspellings as the client’s actual words', () => {
    expect(validateQuote('Build a modern website quikly', fixtures[1].text).valid).toBe(false);
    expect(validateQuote('quikly', fixtures[1].text).valid).toBe(false);
  });
  it('does not treat changed words as evidence', () => {
    expect(validateQuote('pay', 'need payments').valid).toBe(false);
    expect(validateQuote('payments', 'we want to pay online').valid).toBe(false);
    expect(validateQuote('payments', 'we want a blog').valid).toBe(false);
  });
  it('split phrase: up to two fragments, in order', () => {
    expect(validateQuote('launch \u2026 by 15 March', REQ).valid).toBe(true);
    expect(validateQuote('launch ... budget', REQ).valid).toBe(true);
    expect(validateQuote('budget ... launch', REQ).valid).toBe(false);
    expect(validateQuote('a ... b ... c', REQ).valid).toBe(false);
  });
  it('invented requirement is dropped', () => {
    expect(validateQuote('needs a booking system', REQ).valid).toBe(false);
    expect(validateQuote('', REQ).valid).toBe(false);
    expect(validateQuote(null, REQ).valid).toBe(false);
  });
  it('normalise handles thousands separators and unicode', () => {
    expect(normalise('\u20B950,000')).toBe('\u20B950000');
  });
});

describe('validateItems', () => {
  it('keeps real quotes, drops invented ones, and counts the drops', () => {
    const items = [
      { decision: 'type', status: 'confirmed', quote: 'online store' },
      { decision: 'scope', status: 'confirmed', quote: 'needs a booking system' },
      { decision: 'style', status: 'unclear', quote: 'fancy' },
      { decision: 'budget', status: 'missing', quote: null },
    ];
    const r = validateItems(items, REQ);
    expect(r.kept.map((i) => i.decision)).toEqual(['type']);
    expect(r.droppedCount).toBe(3);
  });
  it('every rules item on every fixture passes the validator', () => {
    for (const f of fixtures) {
      const items = extractRules(f.text);
      expect(validateItems(items, f.text).droppedCount).toBe(0);
    }
  });
});
