import { describe, it, expect, vi } from 'vitest';
import { analyse, MAX_INPUT_CHARS } from '../src/engine/analyse.js';

const ok = (items) => vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ items }) }));

describe('analyse', () => {
  it.each([null, {}, { items: {} }, { items: [null] }])('falls back on malformed success payload %s', async (payload) => {
    const fetchImpl = vi.fn(async () => ({ ok: true, json: async () => payload }));
    const result = await analyse('Budget £900', { fetchImpl });
    expect(result.notice).toContain('rules only');
    expect(result.statuses.budget).toBe('confirmed');
  });

  it('combines AI items with rules', async () => {
    const f = ok([{ decision: 'type', status: 'confirmed', quote: 'online store', source: 'llm' }]);
    const r = await analyse('We need an online store, launch by 15 March, budget \u20B950,000.', { fetchImpl: f });
    expect(r.notice).toBeNull();
    expect(r.counts.confirmed).toBe(3);
    expect(JSON.parse(f.mock.calls[0][1].body).text).toMatch(/online store/);
  });
  it('preserves locally found vague clues and reports server-rejected proposals', async () => {
    const fetchImpl = vi.fn(async () => ({ ok: true, json: async () => ({ items: [], droppedCount: 2 }) }));
    const result = await analyse('Build a modern website quickly.', { fetchImpl });
    expect(result.statuses.style).toBe('unclear');
    expect(result.statuses.deadline).toBe('unclear');
    expect(result.droppedCount).toBe(2);
  });
  it('falls back when the server reports that every proposal was rejected', async () => {
    const fetchImpl = vi.fn(async () => ({ ok: true, json: async () => ({ items: [], droppedCount: 1 }) }));
    const result = await analyse('Budget £900', { fetchImpl });
    expect(result.notice).toContain('rules only');
    expect(result.statuses.budget).toBe('confirmed');
  });
  it('falls back to rules only, with a notice, when the AI step fails', async () => {
    const down = vi.fn(async () => ({ ok: false, status: 502, json: async () => ({}) }));
    const r = await analyse('Budget \u20B920,000 in 5 days', { fetchImpl: down });
    expect(r.notice).toMatch(/rules only/);
    expect(r.counts.confirmed).toBe(2);
    const boom = vi.fn(async () => { throw new Error('offline'); });
    expect((await analyse('Budget \u20B920,000', { fetchImpl: boom })).notice).toBeTruthy();
  });
  it('falls back after aborting a stalled response body', async () => {
    const fetchImpl = vi.fn(async (_url, { signal }) => ({
      ok: true,
      json: () => new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
      }),
    }));
    const result = await analyse('Budget £900', { fetchImpl, timeoutMs: 5 });
    expect(result.notice).toMatch(/rules only/);
    expect(result.statuses.budget).toBe('confirmed');
  });
  it('surfaces rate-limit and validation errors instead of hiding them', async () => {
    const limited = vi.fn(async () => ({ ok: false, status: 429, json: async () => ({ error: 'Too many requests. Try again in a minute.' }) }));
    await expect(analyse('hi', { fetchImpl: limited })).rejects.toThrow(/Too many/);
  });
  it('rejects empty and over-long input before any network call', async () => {
    const f = ok([]);
    await expect(analyse('   ', { fetchImpl: f })).rejects.toThrow();
    await expect(analyse('x'.repeat(MAX_INPUT_CHARS + 1), { fetchImpl: f })).rejects.toThrow(/too long/);
    expect(f).not.toHaveBeenCalled();
  });
});
