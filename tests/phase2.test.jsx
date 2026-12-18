import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { labelRequest } from '../src/engine/labeller.js';
import { assessReadiness } from '../src/engine/readiness.js';
import { buildClientBrief, toClientMarkdown } from '../src/engine/clientBrief.js';
import { buildScopeBoundaries } from '../src/engine/scopeBoundaries.js';
import { acceptanceCriteria } from '../src/engine/acceptance.js';
import { detectProjectType, coverTopics } from '../src/engine/projectTypes.js';
import ReadinessPanel from '../src/components/ReadinessPanel.jsx';
import ClientBrief from '../src/components/ClientBrief.jsx';

const vague = 'Build me a modern website. Make it professional and deliver it soon.';
const clear = 'I need a five-page portfolio website with Home, About, Services, Projects and Contact pages. Use a dark theme. Deliver it within three weeks. My budget is \u20B915,000. No blog.';
const L = (decision, status, quote) => ({ decision, status, quote, source: 'llm' });
const topicsFor = (t) => { const ty = detectProjectType(t); return ty ? coverTopics(t, ty.id) : []; };
const ready = (t, items = []) => { const { rows } = labelRequest(t, items); return { rows, ...assessReadiness({ rows, topics: topicsFor(t) }) }; };
const dim = (r, id) => r.dimensions.find((d) => d.id === id);

describe('readiness assessment', () => {
  it('a vague request is Not ready, with scope, deadline and budget as blockers', () => {
    const r = ready(vague, [L('type', 'confirmed', 'website'), L('style', 'unclear', 'modern'), L('deadline', 'unclear', 'soon')]);
    expect(r.verdict).toBe('Not ready');
    expect(r.ready).toBe(false);
    expect(r.blockers).toEqual(['Scope completeness', 'Deadline readiness', 'Budget readiness']);
    expect(dim(r, 'deadline').state).toBe('partial');
    expect(dim(r, 'budget').state).toBe('open');
    expect(r.nextActions.length).toBeGreaterThan(0);
  });
  it('a detailed request is Ready on scope, deadline and budget, with evidence quoted', () => {
    const r = ready(clear, [L('type', 'confirmed', 'portfolio website'), L('style', 'confirmed', 'dark theme')]);
    expect(dim(r, 'scope').state).toBe('ready');
    expect(dim(r, 'deadline').evidence[0]).toMatch(/three weeks/);
    expect(dim(r, 'budget').evidence).toEqual(['My budget is \u20B915,000'].map(() => expect.stringContaining('15,000')));
    expect(r.blockers).toEqual([]);
  });
  it('acceptance readiness comes from the project-type checklist, not from guesswork', () => {
    expect(dim(ready(vague), 'acceptance').state).toBe('open');
  });
  it('an unresolved conflict stops a Ready dimension and the overall verdict', () => {
    const { rows } = labelRequest(clear, [L('type', 'confirmed', 'portfolio website'), L('style', 'confirmed', 'dark theme')]);
    const r = assessReadiness({ rows, topics: topicsFor(clear), conflicts: [{ decision: 'deadline' }] });
    expect(dim(r, 'deadline').state).toBe('partial');
    expect(dim(r, 'deadline').conflicted).toBe(true);
    expect(r.ready).toBe(false);
    expect(r.blockers).toContain('Deadline readiness');
  });
  it('states that the percentage is not a probability', () => {
    expect(ready(vague).method).toMatch(/not a prediction|guide/);
  });
  it('renders verdict, six dimensions and next actions as text', () => {
    const out = renderToStaticMarkup(<ReadinessPanel readiness={ready(vague)} />);
    expect(out).toContain('Ready to start?');
    for (const l of ['Requirement clarity', 'Scope completeness', 'Deadline readiness', 'Budget readiness', 'Content readiness', 'Acceptance readiness']) expect(out).toContain(l);
    expect(out).toContain('Next actions');
    expect(out).toContain('not stated');
  });
});

describe('client-ready brief', () => {
  const make = (text, items = []) => {
    const { rows } = labelRequest(text, items);
    const topics = topicsFor(text);
    const boundaries = buildScopeBoundaries({ rows, texts: [text] });
    return { text, rows, doc: buildClientBrief({ request: text, rows, boundaries, criteria: acceptanceCriteria(rows), topics, generatedAt: '2026-12-12' }) };
  };
  it('has every section and the client approval block', () => {
    const { doc } = make(clear, [L('type', 'confirmed', 'portfolio website')]);
    const md = toClientMarkdown(doc);
    for (const h of ['1. Project overview', '2. Confirmed requirements', '3. Unclear requirements', '4. Missing information', '5. Included scope', '6. Excluded scope', '7. Deliverables', '8. Timeline', '9. Budget', '10. Acceptance criteria', '11. Open decisions', '12. Client approval']) expect(md).toContain(h);
    expect(md).toContain('Signature:');
    expect(md).toContain('not a contract');
  });
  it('invents nothing: every quoted string is the client\'s own words', () => {
    const { text, doc } = make(clear, [L('type', 'confirmed', 'portfolio website'), L('style', 'confirmed', 'dark theme')]);
    const quoted = [...doc.confirmed.map((c) => c.quote), ...doc.included.map((i) => i.quote), ...doc.excluded, ...doc.deliverables, doc.timeline, doc.budget].filter((x) => x !== 'To be confirmed');
    for (const qt of quoted) for (const frag of qt.split(' \u2026 ')) expect(text.toLowerCase()).toContain(frag.toLowerCase());
    expect(doc.excluded).toEqual(['No blog']);
  });
  it('says To be confirmed for a vague request instead of filling in', () => {
    const { doc } = make(vague);
    expect(doc.timeline).toBe('To be confirmed');
    expect(doc.budget).toBe('To be confirmed');
    expect(doc.deliverables).toEqual([]);
    expect(toClientMarkdown(doc)).toContain('To be confirmed');
  });
  it('renders as text with a print button, and escapes HTML', () => {
    const { doc } = make('Build a site <img src=x onerror=alert(1)>');
    const out = renderToStaticMarkup(<ClientBrief doc={doc} />);
    expect(out).toContain('Save as PDF');
    expect(out).not.toContain("Download client Markdown");
    expect(out).toContain('12. Client approval');
    expect(out).not.toContain('<img');
  });
});
