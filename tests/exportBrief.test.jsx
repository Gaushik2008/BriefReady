import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import DownloadBrief from '../src/components/DownloadBrief.jsx';
import { labelRequest } from '../src/engine/labeller.js';
import { buildExport, toMarkdown, toPlainText } from '../src/engine/exportBrief.js';
import { createBrief, editItem, addManualItem } from '../src/engine/brief.js';
import { buildQuestions } from '../src/engine/questions.js';
import { applyReply, auditTrail, createLoop, currentRows, statusesOf, toggleChange } from '../src/engine/replyLoop.js';
import { computeRisk } from '../src/engine/risk.js';

const request = 'Build a modern website quickly.';
const first = labelRequest(request, [
  { decision: 'type', status: 'confirmed', quote: 'website', source: 'llm' },
  { decision: 'style', status: 'unclear', quote: 'modern', source: 'llm' },
  { decision: 'deadline', status: 'unclear', quote: 'quickly', source: 'llm' },
]);
const reply = 'Live by 20 Jan, budget around ₹60,000.';

function make({ withReply = false, undoBudget = false } = {}) {
  let loop = createLoop(first.rows);
  if (withReply) loop = applyReply(loop, reply, labelRequest(reply, []).rows);
  if (undoBudget) loop = toggleChange(loop, 'r1-budget');
  const rows = currentRows(loop);
  let brief = createBrief(rows);
  brief = editItem(brief, 'type', 'a modern website');
  brief = addManualItem(brief, 'Hosting', 'own server');
  return buildExport({
    request, rows, risk: computeRisk(statusesOf(rows)), brief, questions: buildQuestions(rows),
    trail: auditTrail(loop), generatedAt: '2026-12-10',
  });
}

describe('export', () => {
  it('markdown has the request, risk, confirmed lines, open gaps and questions', () => {
    const md = toMarkdown(make());
    expect(md).toContain('# BriefReady draft brief');
    expect(md).toContain('> Build a modern website quickly.');
    expect(md).toContain('**Risk score:** 80 / 100, High');
    expect(md).toContain('**Type:** a modern website _(edited; client said: "website")_');
    expect(md).toContain('**Hosting:** own server _(added by hand)_');
    expect(md).toContain('**Budget** (Missing): To be confirmed');
    expect(md).toContain('**Style** (Unclear): client said: "modern"');
    expect(md).toContain('## Questions for the client');
  });
  it('never lists open decisions as confirmed lines', () => {
    const x = make();
    expect(x.brief.map((b) => b.label)).not.toContain('Budget');
  });
  it('includes the audit trail after a reply, and marks undone changes', () => {
    const md = toMarkdown(make({ withReply: true }));
    expect(md).toContain('## Audit trail');
    expect(md).toContain('Reply 1 · Risk score: 80 →');
    const undone = toMarkdown(make({ withReply: true, undoBudget: true }));
    expect(undone).toContain('Budget: Missing → Confirmed (undone)');
  });
  it('omits the audit trail section before any reply', () => {
    expect(toMarkdown(make())).not.toContain('## Audit trail');
  });
  it('plain text has no markdown syntax and keeps the same content', () => {
    const t = toPlainText(make({ withReply: true }));
    expect(t).not.toMatch(/^#|\*\*|_\(/m);
    expect(t).toContain('CONFIRMED');
    expect(t).toContain('AUDIT TRAIL');
    expect(t).toContain('Risk score');
  });
  it('states that it is a draft, not a contract', () => {
    expect(toPlainText(make())).toContain('not a contract');
  });
});

describe('DownloadBrief', () => {
  it('renders both download buttons', () => {
    const out = renderToStaticMarkup(<DownloadBrief data={make()} />);
    expect(out).toContain('Download Markdown');
    expect(out).toContain('Download text');
  });
});
