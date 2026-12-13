// Roadmap Phase 1: intelligence fixes. Each test is one example from the roadmap or a regression it implies.
import { describe, it, expect } from 'vitest';
import { labelRequest } from '../src/engine/labeller.js';
import { applyReply, auditTrail, createLoop, currentRows, resolveConflict } from '../src/engine/replyLoop.js';
import { classifyScope, detectNewScope } from '../src/engine/scopeCreep.js';
import { changeCue, conflicting, delta } from '../src/engine/facts.js';
import { supportsDecision } from '../src/engine/support.js';
import { conflictQuestions, internalConflicts } from '../src/engine/conflicts.js';
import { coverTopics, detectProjectType, topicQuestions } from '../src/engine/projectTypes.js';

const row = (loop, id) => currentRows(loop).find((r) => r.id === id);
const start = (text) => createLoop(labelRequest(text, []).rows, text);
const reply = (loop, text) => applyReply(loop, text, labelRequest(text, []).rows);
const L = (decision, status, quote) => ({ decision, status, quote, source: 'llm' });

describe('reply engine: explicit replacement with a measured change', () => {
  const original = 'The website needs five pages.';
  it('"Actually, make it seven pages": 5 -> 7, +2 pages, status updated, evidence is the client\'s reply', () => {
    const loop = reply(start(original), 'Actually, make it seven pages.');
    expect(row(loop, 'scope').quote).toMatch(/seven pages/);
    const c = loop.changes.find((x) => x.decision === 'scope');
    expect(c).toMatchObject({ kind: 'changed', cue: 'Actually', delta: '+2 pages' });
    expect(loop.base.find((r) => r.id === 'scope').quote).toMatch(/five pages/); // previous scope preserved
    const line = auditTrail(loop).find((t) => t.kind === 'change');
    expect(line.text).toMatch(/Scope changed from "five pages" to "seven pages" \(\+2 pages\)/);
  });
  it('reductions are measured too', () => {
    expect(delta('five pages', 'three pages')).toBe('-2 pages');
    expect(delta('within two weeks', 'in six weeks')).toBe('+4 weeks');
    expect(delta('budget ₹50,000', '₹60,000')).toBe('+₹10,000');
    expect(delta('launch by 15 March', 'by 20 March')).toBeNull(); // dates are not subtracted
  });
});

describe('"Actually" never authorises unrelated changes elsewhere in the reply', () => {
  const original = 'The website needs five pages. Budget is ₹20,000.';
  it('another sentence without a marker stays a conflict', () => {
    const loop = reply(start(original), 'Actually, make it seven pages. The budget is ₹30,000.');
    expect(row(loop, 'scope').quote).toMatch(/seven pages/); // governed by "Actually"
    expect(row(loop, 'budget').quote).toMatch(/20,000/); // NOT silently replaced
    expect(loop.conflicts).toHaveLength(1);
    expect(loop.conflicts[0]).toMatchObject({ decision: 'budget', delta: '+₹10,000' });
  });
  it('even in the same sentence, a different clause is not governed by the marker', () => {
    const loop = reply(start(original), 'Actually, make it seven pages, and the budget is ₹30,000.');
    expect(row(loop, 'scope').quote).toMatch(/seven pages/);
    expect(row(loop, 'budget').quote).toMatch(/20,000/);
    expect(loop.conflicts.map((c) => c.decision)).toEqual(['budget']);
  });
  it('a marker next to the budget does authorise the budget', () => {
    const loop = reply(start(original), 'The pages are fine. Actually, the budget is ₹30,000.');
    expect(row(loop, 'budget').quote).toMatch(/30,000/);
    expect(loop.conflicts).toHaveLength(0);
  });
  it('the user can still accept the pending conflict afterwards', () => {
    const loop = reply(start(original), 'Actually, make it seven pages. The budget is ₹30,000.');
    const accepted = resolveConflict(loop, loop.conflicts[0].id, 'accept');
    expect(row(accepted, 'budget').quote).toMatch(/30,000/);
    expect(accepted.changes.at(-1).delta).toBe('+₹10,000');
  });
  it('changeCue looks only at the clause holding the new value', () => {
    expect(changeCue('Actually, make it seven pages. Budget is ₹30,000.', '₹30,000')).toBeNull();
    expect(changeCue('Actually, make it seven pages. Budget is ₹30,000.', 'seven pages')).toBe('Actually');
  });
});

describe('conflicts are about facts, not wording', () => {
  it('same fact in different words is not a conflict and is not logged', () => {
    expect(conflicting('deadline', 'launch by 15 March', 'by 15th March')).toBe(false);
    const loop = reply(start('Launch by 15 March.'), 'Yes, by 15th March please.');
    expect(loop.changes).toHaveLength(0);
    expect(loop.conflicts).toHaveLength(0);
  });
  it('a vaguer reply never downgrades a confirmed decision', () => {
    const loop = reply(start('Budget is ₹50,000.'), 'We can be flexible on budget.');
    expect(row(loop, 'budget').status).toBe('confirmed');
    expect(loop.changes).toHaveLength(0);
  });
  it('dark vs light theme is a conflict', () => {
    expect(conflicting('style', 'dark theme', 'light theme')).toBe(true);
    const loop = reply(start('Use a dark theme.'), 'Use a light theme.');
    expect(loop.conflicts[0]).toMatchObject({ decision: 'style', previous: 'dark theme', incoming: 'light theme' });
  });
});

describe('scope detection understands negation and "later"', () => {
  const kind = (text, id = 'payments') => classifyScope(text, []).find((s) => s.id === id)?.kind;
  it('"Add payment integration." is new scope', () => {
    expect(kind('Add payment integration.')).toBe('new');
    expect(detectNewScope('Add payment integration.', []).map((s) => s.id)).toEqual(['payments']);
  });
  it('"We don\'t need payment integration." is not new scope', () => {
    expect(kind("We don't need payment integration.")).toBe('excluded');
    expect(detectNewScope("We don't need payment integration.", [])).toEqual([]);
  });
  it('"Payment integration might be useful later." is possible future scope', () => {
    expect(kind('Payment integration might be useful later.')).toBe('future');
    expect(detectNewScope('Payment integration might be useful later.', [])).toEqual([]);
  });
  it('handles negation of one item in a list and a contrast', () => {
    const r = classifyScope('We need a blog but not payments.', []);
    expect(r.find((s) => s.id === 'blog').kind).toBe('new');
    expect(r.find((s) => s.id === 'payments').kind).toBe('excluded');
    expect(kind('We do not need a blog or payments.')).toBe('excluded');
    expect(kind('Skip the blog, add payments.', 'payments')).toBe('new');
  });
  it('"not sure about payments" is not an exclusion', () => {
    expect(kind("I'm not sure about payments yet.")).toBe('future');
  });
  it('a request after an earlier exclusion is new scope and says it reverses the exclusion', () => {
    const r = classifyScope('Please add payments.', ["We don't need payments."]);
    expect(r[0]).toMatchObject({ kind: 'new', reversesExclusion: true });
  });
  it('an earlier exclusion or "maybe later" does not count as already requested', () => {
    expect(detectNewScope('Add a blog.', ['A blog might come later.']).map((s) => s.id)).toEqual(['blog']);
  });
  it('shows future and excluded items in the trail, never as new scope', () => {
    const loop = reply(start('Build a portfolio website.'), "We don't need payments. A blog might be useful later. Also add an admin dashboard.");
    const kinds = auditTrail(loop).map((t) => `${t.kind}:${t.text.split(': ').pop()}`);
    expect(kinds).toEqual(expect.arrayContaining(['scope:Admin dashboard', 'excluded:Online payments', 'future:Blog']));
    expect(loop.replies[0].newScope.map((s) => s.id)).toEqual(['admin']);
  });
});

describe('semantic evidence: a quote must support its decision', () => {
  it('rejects quotes that clearly belong to another decision', () => {
    expect(supportsDecision('budget', 'website').ok).toBe(false);
    expect(supportsDecision('deadline', 'modern').ok).toBe(false);
    expect(supportsDecision('scope', '₹50,000').ok).toBe(false);
    expect(supportsDecision('style', 'within three weeks').ok).toBe(false);
  });
  it('accepts only category-relevant quotes', () => {
    expect(supportsDecision('budget', 'around ₹60,000').ok).toBe(true);
    expect(supportsDecision('budget', 'affordable').ok).toBe(true);
    expect(supportsDecision('deadline', 'ASAP').ok).toBe(true);
    expect(supportsDecision('scope', '3 sections').ok).toBe(true);
    expect(supportsDecision('audience', 'our bakery').ok).toBe(true);
    expect(supportsDecision('style', 'Build a website').ok).toBe(false);
    expect(supportsDecision('audience', 'Build a website').ok).toBe(false);
  });
  it('drops a mislabelled AI item with a reason, and counts it', () => {
    const text = 'Build a modern website quickly.';
    const r = labelRequest(text, [L('type', 'confirmed', 'website'), L('budget', 'confirmed', 'website'), L('deadline', 'unclear', 'modern')]);
    expect(r.rows.find((x) => x.id === 'budget').status).toBe('missing');
    expect(r.rows.find((x) => x.id === 'deadline').status).toBe('missing');
    expect(r.rows.find((x) => x.id === 'type').status).toBe('confirmed');
    expect(r.droppedCount).toBe(2);
    expect(r.dropped.map((d) => d.reason).join(' ')).toMatch(/budget or price/);
  });
  it('does not let a real but irrelevant quote confirm another category', () => {
    const result = labelRequest('Build a website for a bakery.', [
      L('style', 'confirmed', 'Build a website'),
      L('audience', 'confirmed', 'Build a website'),
    ]);
    expect(result.statuses.style).toBe('missing');
    expect(result.statuses.audience).toBe('missing');
    expect(result.droppedCount).toBe(2);
  });
  it('never applies to rule-built items', () => {
    const r = labelRequest('Budget ₹20,000 in 5 days', []);
    expect(r.droppedCount).toBe(0);
    expect(r.counts.confirmed).toBe(2);
  });
  it('viewing products is not purchasing: no e-commerce analysis, no payment or shipping questions', () => {
    const text = 'I need a modern website for my bakery. It should be ready soon. Customers should be able to see our products.';
    const type = detectProjectType(text);
    expect(type.id).toBe('website');
    const topics = coverTopics(text, type.id);
    const asked = topicQuestions(topics).map((q) => q.id);
    for (const id of ['topic-payment', 'topic-shipping', 'topic-cart', 'topic-inventory', 'topic-refunds', 'topic-orders', 'topic-products']) expect(asked).not.toContain(id);
    expect(topics.map((t) => t.id)).not.toEqual(expect.arrayContaining(['payment', 'shipping']));
  });
});

describe('contradictions inside the original request', () => {
  it('flags two different deadlines and asks which applies, quoting both', () => {
    const c = internalConflicts('We need a website in 2 weeks, launch by 15 March.');
    expect(c).toHaveLength(1);
    expect(c[0]).toMatchObject({ decision: 'deadline' });
    expect(c[0].quotes).toHaveLength(2);
    const q = conflictQuestions(c)[0];
    expect(q.priority).toBe('P1');
    expect(q.text).toMatch(/Which one applies\?/);
    for (const quote of c[0].quotes) expect(q.text).toContain(quote);
  });
  it('flags two page counts, two budgets and a dark/light theme', () => {
    expect(internalConflicts('We want 5 pages. Actually 8 pages.').map((x) => x.decision)).toContain('scope');
    expect(internalConflicts('Budget ₹10,000 or maybe ₹25,000.').map((x) => x.decision)).toContain('budget');
    expect(internalConflicts('A dark theme, but with a light theme for the blog.').map((x) => x.id)).toContain('conflict-theme');
  });
  it('does not flag a consistent request, or the same fact twice', () => {
    expect(internalConflicts('Launch by 15 March. Budget ₹50,000. 5 pages.')).toEqual([]);
    expect(internalConflicts('5 working days. That is five days.')).toEqual([]);
  });
});
