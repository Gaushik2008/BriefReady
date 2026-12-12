import { describe, it, expect, vi } from 'vitest';
import { analyseProgressive } from '../src/engine/progressive.js';
import { analyseFast, analyse, clearAnalysisCache } from '../src/engine/analyse.js';

const text = 'We need an online store for our bakery, launch by 15 March, budget \u20B950,000.';
const okFetch = (items) => vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ items }) }));

describe('analyseFast', () => {
  it('answers instantly from rules and keywords, with no network', () => {
    const f = analyseFast(text);
    expect(f.counts.confirmed).toBeGreaterThanOrEqual(2); // deadline and budget from rules
    expect(f.rows.find((r) => r.id === 'budget').status).toBe('confirmed');
    expect(f.notice).toBeNull();
  });
  it('rejects empty and over-long input like the full path', () => {
    expect(() => analyseFast('  ')).toThrow();
    expect(() => analyseFast('x'.repeat(5000))).toThrow(/too long/);
  });
});

describe('analyseProgressive', () => {
  it('shows the quick read first, then returns the AI result', async () => {
    clearAnalysisCache();
    const order = [];
    const out = await analyseProgressive(text, {
      onFast: () => order.push('fast'),
      analyseImpl: async (t) => { order.push('ai'); return analyse(t, { fetchImpl: okFetch([{ decision: 'audience', status: 'unclear', quote: 'our bakery', source: 'llm' }]) }); },
    });
    expect(order).toEqual(['fast', 'ai']);
    expect(out.error).toBeNull();
    expect(out.full.rows.find((r) => r.id === 'audience').status).toBe('unclear');
  });
  it('keeps the quick read when the AI fails', async () => {
    const out = await analyseProgressive(text, { analyseImpl: async () => { throw new Error('boom'); } });
    expect(out.fast.rows.length).toBe(7);
    expect(out.full).toBeNull();
    expect(out.error.message).toBe('boom');
  });
  it('drops a stale AI answer when a newer request has started', async () => {
    const out = await analyseProgressive(text, { isCurrent: () => false, analyseImpl: async () => ({ rows: [] }) });
    expect(out.full).toBeNull();
  });
  it('throws before any network call on bad input', async () => {
    const analyseImpl = vi.fn();
    await expect(analyseProgressive('', { analyseImpl })).rejects.toThrow();
    expect(analyseImpl).not.toHaveBeenCalled();
  });
});
