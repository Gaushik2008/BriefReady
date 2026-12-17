import { describe, it, expect } from 'vitest';
import { labelRequest, enforceSpecificity } from '../src/engine/labeller.js';
import { explainRow } from '../src/engine/evidence.js';

const L = (decision, status, quote) => ({ decision, status, quote, source: 'llm' });
const row = (r, id) => r.rows.find((x) => x.id === id);

describe('specificity guard: a vague quote never becomes Confirmed', () => {
  const text = 'I need a modern website for my bakery. It should be ready soon. Customers should be able to see our products. Budget is affordable.';

  it('"ready soon" cannot confirm a deadline; the row says why', () => {
    const r = labelRequest(text, [L('deadline', 'confirmed', 'ready soon')]);
    const d = row(r, 'deadline');
    expect(d.status).toBe('unclear');
    expect(d.quote).toBe('ready soon');
    expect(d.downgraded).toMatch(/no date or length of time/);
    expect(explainRow(d).summary).toContain('ready soon');
    expect(explainRow(d).summary).toMatch(/no date or length of time/);
  });
  it('"affordable" cannot confirm a budget', () => {
    expect(row(labelRequest(text, [L('budget', 'confirmed', 'affordable')]), 'budget').status).toBe('unclear');
  });
  it('"modern" cannot confirm a style, but a concrete direction can', () => {
    expect(row(labelRequest(text, [L('style', 'confirmed', 'modern website')]), 'style').status).toBe('unclear');
    const t2 = 'Use a dark theme with our brand colours.';
    expect(row(labelRequest(t2, [L('style', 'confirmed', 'dark theme')]), 'style').status).toBe('confirmed');
  });
  it('specific timing and money stay Confirmed', () => {
    const t = 'Delivery within three weeks. Budget \u20B915,000.';
    expect(row(labelRequest(t, [L('deadline', 'confirmed', 'within three weeks')]), 'deadline').status).toBe('confirmed');
    expect(row(labelRequest('Ship by Friday.', [L('deadline', 'confirmed', 'by Friday')]), 'deadline').status).toBe('confirmed');
    expect(row(labelRequest(t, [L('budget', 'confirmed', '\u20B915,000')]), 'budget').status).toBe('confirmed');
    expect(labelRequest('Delivery within three weeks, or by Friday.').statuses.deadline).toBe('unclear');
  });
  it('viewing products is not purchasing: no payment or store decision is invented', () => {
    const r = labelRequest(text, [L('type', 'confirmed', 'website'), L('scope', 'confirmed', 'see our products')]);
    expect(r.rows.map((x) => x.quote).join('|')).not.toMatch(/pay|buy|purchase|checkout|cart/i);
    expect(row(r, 'budget').status).not.toBe('confirmed');
  });
  it('leaves rule-built and already-Unclear items untouched', () => {
    const rule = { decision: 'deadline', status: 'confirmed', quote: 'soon', source: 'rules' };
    expect(enforceSpecificity(rule)).toBe(rule);
    const u = L('deadline', 'unclear', 'soon');
    expect(enforceSpecificity(u)).toBe(u);
  });
  it('the downgrade lowers the risk less than a confirmation would', () => {
    const t = 'Make it ready soon.';
    expect(labelRequest(t, [L('deadline', 'confirmed', 'ready soon')]).counts.confirmed).toBe(0);
  });
});
