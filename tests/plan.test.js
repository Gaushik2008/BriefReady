import { internalConflicts } from '../src/engine/conflicts.js';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import Plan from '../src/Plan.jsx';
import { estimate, cycles } from '../src/plan.js';

const rows = [
  { id: 'budget', status: 'confirmed', quote: '₹50,000' },
  { id: 'deadline', status: 'confirmed', quote: 'within six weeks' },
];
const loop = { original: 'Build a website with payments and an admin dashboard.' };
describe('delivery planning', () => {
  it('keeps client limits separate from hypothetical constraints', () => {
    const before = structuredClone({ rows, loop });
    const p = estimate(rows, loop, { budget: 1, deadline: 1 });
    expect(p.client).toEqual({ budget: 50000, days: 30, currency: 'INR' });
    expect(p.budgetFit).toBe('Shortfall');
    expect(p.timelineFit).toBe('Shortfall');
    expect({ rows, loop }).toEqual(before);
    expect(estimate(rows, loop).budget).toBe(50000);
  });
  it('uses the range ceiling and refuses implicit exchange rates', () => {
    const request = [{ ...rows[0], quote: '$2k to $5k' }];
    expect(estimate([{ ...rows[0], quote: '$2k or $5k' }]).budget).toBeNull();
    expect(estimate([{ ...rows[0], quote: 'Budget $2k' }], { original: 'Budget $2k to $5k.' }).budget).toBe(
      5000,
    );
    expect(estimate(request).budget).toBe(5000);
    expect(estimate(request, null, { currency: 'EUR' }).budgetFit).toBe('Unknown');
    expect(estimate(rows, { ...loop, conflicts: [{ decision: 'budget' }] }).budget).toBeNull();
  });
  it('itemizes overhead and handles daily rates and team capacity', () => {
    const p = estimate([], null, {
      include: { deployment: false },
      baseLow: 10,
      baseHigh: 20,
      maintenance: 1,
      testing: 20,
      contingency: 10,
      unit: 'day',
      rate: 500,
      capacity: 5,
      team: 2,
    });
    expect(p.hours).toEqual([15, 28]);
    expect(p.cost).toEqual([1500, 2800]);
    expect(p.days).toEqual([2, 3]);
    expect(p.breakdown[0].integration).toBe(0);
  });
  it('tracks scope reversals and inferred prerequisites', () => {
    const p = estimate(rows, {
      ...loop,
      replies: [{ text: 'Payments can wait until phase two.' }, { text: 'No admin dashboard.' }],
    });
    expect(p.dependencies).toEqual(['Hosting', 'Domain', 'Production configuration']);
    expect(p.work.find((w) => w.id === 'payments').history).toHaveLength(2);
    expect(p.work.find((w) => w.id === 'admin').kind).toBe('excluded');
    expect(estimate(rows, loop, { reviewed: { Checkout: true } }).pending).not.toContain('Checkout');
  });
  it('detects cycles and omitted prerequisites', () => {
    expect(cycles({ a: ['b'], b: ['a'] })).toEqual(['a → b → a']);
    const p = estimate(rows, loop, { links: { admin: ['payments'], payments: ['admin'] } });
    expect(p.blockers.join(' ')).toContain('Circular dependency');
    expect(
      estimate(rows, loop, { links: { admin: ['payments'] }, include: { payments: false } }).blockers,
    ).toContain('admin requires payments');
  });
  it('reduces work and blockers when phasing or selecting essentials', () => {
    const full = estimate(rows, loop);
    const first = estimate(rows, loop, { scenario: 'phased', phase: { admin: 2, payments: 1 } });
    const mvp = estimate(rows, loop, { scenario: 'mvp', priority: { payments: 'Essential' } });
    expect(first.cost).toEqual(mvp.cost);
    expect(first.hours[1]).toBeLessThan(full.hours[1]);
    expect(first.dependencies).not.toContain('Roles');
    expect(first.dependencies).toContain('Payment provider');
    expect(first.contributors.delivery).toBeLessThan(full.contributors.delivery);
  });
  it('blocks invalid assumptions without poisoning the ranges', () => {
    const p = estimate([], null, { capacity: 0, rate: -1, team: Infinity, baseLow: 55, baseHigh: 10 });
    expect(p.blockers).toContain('Check capacity input');
    expect(p.days.every(Number.isFinite)).toBe(true);
    expect(p.hours[0]).toBeLessThanOrEqual(p.hours[1]);
    expect(p.quoteReady).toBe(false);
  });
  it('renders comparison and dependencies with default settings', () => {
    const html = renderToStaticMarkup(createElement(Plan, { rows, loop }));
    expect(html).toContain('Full scope reference');
    expect(html).toContain('Payment provider');
    expect(html).not.toContain('NaN');
  });
});

it('distinguishes intervals from competing budget offers across the workspace', () => {
  expect(internalConflicts('Budget €900–€1200.')).toEqual([]);
  expect(internalConflicts('Budget €900 or €1200.')).toHaveLength(1);
});
