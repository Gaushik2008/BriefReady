import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { labelRequest } from '../src/engine/labeller.js';
import { buildScopeBoundaries } from '../src/engine/scopeBoundaries.js';
import { acceptanceCriteria } from '../src/engine/acceptance.js';
import { buildExport, toMarkdown, toPlainText } from '../src/engine/exportBrief.js';
import { buildQuestions } from '../src/engine/questions.js';
import { computeRisk } from '../src/engine/risk.js';
import { statusesOf } from '../src/engine/replyLoop.js';
import ScopePanel from '../src/components/ScopePanel.jsx';

const text = 'I need a five-page portfolio website, delivered within three weeks, budget \u20B915,000. No blog and without online payments.';
const { rows } = labelRequest(text, []);

describe('scope boundaries', () => {
  const b = buildScopeBoundaries({ rows, texts: [text] });
  it('lists only confirmed, quoted decisions as included', () => {
    expect(b.included.map((i) => i.label).sort()).toEqual(['Budget', 'Deadline', 'Scope']);
    for (const i of b.included) expect(text.includes(i.quote)).toBe(true);
  });
  it('lists exclusions the client actually wrote, verbatim', () => {
    expect(b.excluded.map((e) => e.quote)).toEqual(['No blog', 'without online payments']);
    for (const e of b.excluded) expect(text.includes(e.quote)).toBe(true);
  });
  it('invents no exclusions when the client wrote none', () => {
    expect(buildScopeBoundaries({ rows, texts: ['Build a portfolio website, no later than May.'] }).excluded).toEqual([]);
  });
  it('puts unclear, missing and new-in-reply items under needs agreement', () => {
    const nb = buildScopeBoundaries({ rows, texts: [text], newScope: [{ label: 'Admin dashboard', quote: 'admin dashboard', why: 'Needs login.' }] });
    expect(nb.needsAgreement.some((n) => n.label === 'Style' && n.reason === 'not stated')).toBe(true);
    expect(nb.needsAgreement.some((n) => n.label === 'Admin dashboard' && /admin dashboard/.test(n.reason))).toBe(true);
  });
});

describe('acceptance criteria', () => {
  it('has one criterion per confirmed decision, each quoting the client, none for open ones', () => {
    const c = acceptanceCriteria(rows);
    expect(c.map((x) => x.label).sort()).toEqual(['Budget', 'Deadline', 'Scope']);
    for (const x of c) expect(x.criterion).toContain(`"${x.quote}"`);
  });
  it('gives nothing when nothing is confirmed', () => {
    expect(acceptanceCriteria(labelRequest('Make it nice.', []).rows)).toEqual([]);
  });
});

describe('panel and export', () => {
  const boundaries = buildScopeBoundaries({ rows, texts: [text] });
  const criteria = acceptanceCriteria(rows);
  it('renders as plain text, empty states included', () => {
    const out = renderToStaticMarkup(<ScopePanel boundaries={boundaries} criteria={criteria} />);
    expect(out).toContain('Scope boundaries');
    expect(out).toContain('Draft acceptance criteria');
    const none = renderToStaticMarkup(<ScopePanel boundaries={{ included: [], excluded: [], needsAgreement: [] }} criteria={[]} />);
    expect(none).toContain('The client has excluded nothing.');
  });
  it('is included in the Markdown and text exports, and old callers still work', () => {
    const risk = computeRisk(statusesOf(rows));
    const base = { request: text, rows, risk, brief: [], questions: buildQuestions(rows), trail: [], generatedAt: '2026-12-12' };
    const md = toMarkdown(buildExport({ ...base, boundaries, criteria }));
    expect(md).toContain('## Scope boundaries');
    expect(md).toContain('## Draft acceptance criteria');
    expect(toPlainText(buildExport({ ...base, boundaries, criteria }))).toContain('DRAFT ACCEPTANCE CRITERIA');
    expect(toMarkdown(buildExport(base))).not.toContain('## Scope boundaries'); // optional fields stay optional
  });
});
