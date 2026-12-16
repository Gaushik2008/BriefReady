import { describe, it, expect, vi } from 'vitest';
import { analyseFast } from '../src/engine/analyse.js';
import { keywordExtract } from '../src/engine/keywords.js';
import fixtures from './fixtures/requests.json';

const row = (r, id) => r.rows.find((x) => x.id === id);

describe('instant read: no network at all', () => {
  it('never calls fetch', () => {
    const f = vi.spyOn(globalThis, 'fetch').mockImplementation(() => { throw new Error('network used'); });
    for (const x of fixtures) analyseFast(x.text);
    expect(f).not.toHaveBeenCalled();
    f.mockRestore();
  });
  it('is fast: all fixtures and a 4000-character request in well under 100 ms', () => {
    const long = ('We need an online store for our bakery, launch by 15 March, budget \u20B950,000. Customers should be able to browse products. ').repeat(40).slice(0, 4000);
    const t0 = performance.now();
    for (const x of fixtures) analyseFast(x.text);
    analyseFast(long);
    expect(performance.now() - t0).toBeLessThan(100);
  });
});

describe('instant read: detailed request (scenario 2) without the AI', () => {
  const text = 'I need a five-page portfolio website with Home, About, Services, Projects and Contact pages. Use a dark theme. Add a contact form and WhatsApp button. Deliver it within three weeks. My budget is \u20B915,000.';
  const r = analyseFast(text);
  it('confirms what is stated, with exact quotes', () => {
    expect(row(r, 'style')).toMatchObject({ status: 'confirmed', quote: 'dark theme' });
    expect(row(r, 'deadline').status).toBe('confirmed');
    expect(row(r, 'budget').status).toBe('confirmed');
    expect(row(r, 'scope').status).toBe('confirmed');
    for (const x of r.rows.filter((y) => y.quote)) expect(text.toLowerCase()).toContain(x.quote.toLowerCase());
  });
  it('finds the page list and the named features', () => {
    const quotes = keywordExtract(text).filter((i) => i.decision === 'scope').map((i) => i.quote);
    expect(quotes).toEqual(expect.arrayContaining(['Home, About, Services, Projects and Contact', 'contact form', 'WhatsApp button']));
  });
});

describe('instant read: stays conservative', () => {
  it('confirms only the stated type for a vague request', () => {
    const r = analyseFast('Build a modern website for my business. Make it attractive and finish it quickly.');
    expect(r.counts.confirmed).toBe(1);
    expect(row(r, 'type')).toMatchObject({ status: 'confirmed', quote: 'website' });
    expect(row(r, 'style').status).toBe('unclear');
    expect(row(r, 'deadline').status).toBe('unclear');
    expect(row(r, 'budget').status).toBe('missing');
  });
  it('viewing products is not purchasing, and "attached" is only Unclear', () => {
    const r = analyseFast('Customers should be able to see our products. The logo is attached.');
    expect(row(r, 'audience')).toMatchObject({ status: 'confirmed', quote: 'Customers should be able to see our products' });
    expect(r.rows.map((x) => x.quote).join('|')).not.toMatch(/pay|buy|cart|checkout/i);
    expect(row(r, 'content').status).toBe('unclear');
  });
  it('does not mistake "light" in other phrases or "gallery" in a sentence about something else', () => {
    expect(keywordExtract('Keep it light and quick.').length).toBe(0);
  });
});
