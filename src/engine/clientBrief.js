import { budgetHint } from './budgetHint.js';
// The client-facing brief. Built only from what the client said and what is still open:
// every statement quotes the client, or says "To be confirmed". Nothing is assumed or filled in.
import { markdownLine, markdownQuote } from './markdown.js';

function clarification(row) {
  if (row.evidence?.conflicts?.length) return 'Which of the conflicting values should we use?';
  return budgetHint(row) ?? ({
    budget: 'What amount and currency should we plan for?',
    type: 'What should we build?',
    style: 'Can you share a visual reference and what you like about it?',
    scope: 'Which features belong in the first release?',
    deadline: 'What is the target delivery date, and is it flexible?',
    audience: 'Who will use this, and what should they be able to do?',
    content: 'Who will provide the content and assets, and when?',
  })[row.id];
}

const TBC = 'To be confirmed';

const quoteOf = (rows, id) => rows.find((r) => r.id === id && r.status === 'confirmed' && r.quote)?.quote ?? null;

export function buildClientBrief({ request, rows, boundaries, criteria = [], topics = [], generatedAt, preparedBy = '' }) {
  const confirmed = rows.filter((r) => r.status === 'confirmed' && r.quote);
  const unclear = rows.filter((r) => r.status === 'unclear');
  const missing = rows.filter((r) => r.status === 'missing');
  const type = quoteOf(rows, 'type');
  const scope = quoteOf(rows, 'scope');

  return {
    title: 'Project brief',
    generatedAt,
    preparedBy,
    overview: { request, type: type ?? TBC },
    confirmed: confirmed.map((r) => ({ label: r.label, quote: r.quote })),
    unclear: unclear.map((r) => ({ hint: clarification(r), label: r.label, quote: r.quote ?? null })),
    missing: missing.map((r) => r.label),
    included: [
      ...boundaries.included.map((i) => ({ label: i.label, quote: i.quote })),
      ...topics.filter((t) => t.status === 'confirmed' && t.quote && !(boundaries.later ?? []).some((l) => String(t.quote).toLowerCase().includes(String(l.quote).toLowerCase()))).map((t) => ({ label: t.label, quote: t.quote })),
    ],
    excluded: boundaries.excluded.map((e) => e.quote),
    later: (boundaries.later ?? []).map((l) => `${l.label}: ${q(l.quote)}`),
    deliverables: [type, scope].filter(Boolean),
    timeline: quoteOf(rows, 'deadline') ?? TBC,
    budget: quoteOf(rows, 'budget') ?? TBC,
    acceptance: criteria.map((c) => c.criterion),
    openDecisions: boundaries.needsAgreement.map((n) => `${n.label}: ${n.reason}`),
    approval:
      'By signing, the client confirms the requirements listed above as Confirmed, and agrees that the open decisions will be settled in writing before work starts.',
    disclaimer: 'Prepared with BriefReady. A draft to align expectations, not a contract.',
  };
}

const q = (s) => `"${markdownLine(s)}"`;

export function toClientMarkdown(d) {
  const out = [`# ${d.title}`, ''];
  if (d.generatedAt) out.push(`Date: ${d.generatedAt}`);
  if (d.preparedBy) out.push(`Prepared by: ${markdownLine(d.preparedBy)}`);
  out.push('', '## 1. Project overview', '', ...markdownQuote(d.overview.request), '', `**Project type:** ${markdownLine(d.overview.type)}`, '');
  out.push('## 2. Confirmed requirements', '', ...(d.confirmed.length ? d.confirmed.map((c) => `- **${c.label}:** ${q(c.quote)}`) : ['- _Nothing confirmed yet._']), '');
  out.push('## 3. Unclear requirements', '', ...(d.unclear.length ? d.unclear.map((u) => `- **${u.label}:** ${u.quote ? `the client said ${q(u.quote)}. ${u.hint ?? "Please clarify what you mean."}` : TBC}`) : ['- _None._']), '');
  out.push('## 4. Missing information', '', ...(d.missing.length ? d.missing.map((m) => `- ${m}: not stated`) : ['- _None._']), '');
  out.push('## 5. Included scope', '', ...(d.included.length ? d.included.map((i) => `- ${i.label}: ${q(i.quote)}`) : [`- ${TBC}`]), '');
  out.push('## 6. Excluded scope', '', ...(d.excluded.length ? d.excluded.map((e) => `- ${q(e)}`) : ['- Nothing excluded by the client so far.']), ...((d.later ?? []).length ? ['', 'Deferred to a later phase, not part of this scope:', ...d.later.map((l) => `- ${l}`)] : []), '');
  out.push('## 7. Deliverables', '', ...(d.deliverables.length ? d.deliverables.map((x) => `- ${q(x)}`) : [`- ${TBC}`]), '');
  out.push('## 8. Timeline', '', d.timeline === TBC ? TBC : q(d.timeline), '');
  out.push('## 9. Budget', '', d.budget === TBC ? TBC : q(d.budget), '');
  out.push('## 10. Acceptance criteria (draft)', '', ...(d.acceptance.length ? d.acceptance.map((a) => `- ${markdownLine(a)}`) : [`- ${TBC}`]), '');
  out.push('## 11. Open decisions', '', ...(d.openDecisions.length ? d.openDecisions.map((o) => `- ${markdownLine(o)}`) : ['- _None._']), '');
  out.push('## 12. Client approval', '', d.approval, '', 'Client name: ______________________', '', 'Signature: ________________________', '', 'Date: _____________________________', '');
  out.push('---', `_${d.disclaimer}_`, '');
  return out.join('\n');
}
