import { describe, it, expect } from 'vitest';
import { DECISIONS, TOTAL_WEIGHT, emptyChecklist, getDecision, questionOrder } from '../src/engine/checklist.js';

describe('checklist: seven decisions', () => {
  it('has exactly seven decisions with the README weights', () => {
    expect(DECISIONS).toHaveLength(7);
    const w = Object.fromEntries(DECISIONS.map((d) => [d.id, d.weight]));
    expect(w).toEqual({ type: 1, style: 1, deadline: 3, scope: 3, budget: 3, content: 2, audience: 2 });
    expect(TOTAL_WEIGHT).toBe(15);
  });

  it('assigns priorities P1 / P2 / P3 as in section 10', () => {
    const p = Object.fromEntries(DECISIONS.map((d) => [d.id, d.priority]));
    expect(p).toEqual({ type: null, style: 'P3', deadline: 'P1', scope: 'P1', budget: 'P1', content: 'P2', audience: 'P2' });
  });

  it('starts every decision as Missing with no quote', () => {
    for (const row of emptyChecklist()) {
      expect(row.status).toBe('missing');
      expect(row.quote).toBeNull();
      expect(row.text).toBe('To be confirmed');
    }
  });

  it('throws on an unknown decision', () => {
    expect(() => getDecision('colour')).toThrow();
  });

  it('orders questions P1, P2, P3 then Type, and skips confirmed', () => {
    const st = { type: 'confirmed', style: 'unclear', deadline: 'unclear' }; // rest missing
    expect(questionOrder(st).map((d) => d.id)).toEqual(['deadline', 'scope', 'budget', 'content', 'audience', 'style']);
    const st2 = { deadline: 'confirmed', scope: 'confirmed', budget: 'confirmed' };
    expect(questionOrder(st2).map((d) => d.id)).toEqual(['content', 'audience', 'style', 'type']);
  });
});
