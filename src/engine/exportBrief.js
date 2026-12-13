// Phase 3, step 5: export the brief as Markdown or plain text, including the audit trail.
// Built only from what the app already holds: client words, confirmed lines, open gaps, questions.
// Nothing is invented and nothing is sent anywhere; the user downloads and sends it themselves.
import { formatQuestions } from './questions.js';
import { markdownLine, markdownQuote } from './markdown.js';

const WORD = { confirmed: 'Confirmed', unclear: 'Unclear', missing: 'Missing' };

export function buildExport({ request, rows, risk, brief, questions, trail, generatedAt, boundaries = null, criteria = [] }) {
  const open = rows.filter((r) => r.status !== 'confirmed');
  return {
    title: 'BriefReady draft brief',
    generatedAt,
    request,
    risk: `${risk.score} / 100, ${risk.band}: ${risk.advice.toLowerCase()}`,
    brief: brief.map((b) => ({
      label: b.label,
      text: b.text,
      done: b.done,
      note: b.manual ? 'added by hand' : b.edited ? `edited; client said: "${b.original}"` : null,
    })),
    open: open.map((r) => ({
      label: r.label,
      status: WORD[r.status],
      detail: r.quote ? `client said: "${r.quote}"` : 'To be confirmed',
    })),
    boundaries: boundaries && {
      excluded: boundaries.excluded.map((x) => x.quote),
      needsAgreement: boundaries.needsAgreement.map((n) => `${n.label}: ${n.reason}`),
    },
    criteria: criteria.map((c) => c.criterion),
    questions: formatQuestions(questions),
    trail: trail.map((t) => `${t.text}${t.undone ? ' (undone)' : ''}${t.quote && !t.undone ? ` ["${t.quote}"]` : ''}`),
    disclaimer: 'A draft to start the conversation, not a contract. Check every line before you quote.',
  };
}

export function toMarkdown(x) {
  const out = [`# ${x.title}`, ''];
  if (x.generatedAt) out.push(`Generated: ${x.generatedAt}`, '');
  out.push('## Client request', '', ...markdownQuote(x.request), '');
  out.push(`**Risk score:** ${x.risk}`, '');
  out.push('## Confirmed', '');
  out.push(...(x.brief.length ? x.brief.map((b) => `- [${b.done ? 'x' : ' '}] **${markdownLine(b.label)}:** ${markdownLine(b.text)}${b.note ? ` _(${markdownLine(b.note)})_` : ''}`) : ['_Nothing confirmed yet._']), '');
  out.push('## Still open', '');
  out.push(...(x.open.length ? x.open.map((o) => `- **${o.label}** (${o.status}): ${markdownLine(o.detail)}`) : ['_Nothing open._']), '');
  if (x.boundaries) {
    out.push('## Scope boundaries', '', '**Excluded by the client:**', ...(x.boundaries.excluded.length ? x.boundaries.excluded.map((t) => `- "${markdownLine(t)}"`) : ['- _Nothing excluded._']), '');
    out.push('**Needs agreement:**', ...(x.boundaries.needsAgreement.length ? x.boundaries.needsAgreement.map((t) => `- ${markdownLine(t)}`) : ['- _Nothing open._']), '');
  }
  if (x.criteria?.length) out.push('## Draft acceptance criteria', '', ...x.criteria.map((t) => `- ${markdownLine(t)}`), '');
  if (x.questions) out.push('## Questions for the client', '', ...x.questions.split('\n').map((line) => '    ' + line), '');
  if (x.trail.length) out.push('## Audit trail', '', ...x.trail.map((t) => `- ${markdownLine(t)}`), '');
  out.push('---', `_${x.disclaimer}_`, '');
  return out.join('\n');
}

export function toPlainText(x) {
  const out = [x.title.toUpperCase(), ''];
  if (x.generatedAt) out.push(`Generated: ${x.generatedAt}`, '');
  out.push('CLIENT REQUEST', x.request, '', `RISK SCORE: ${x.risk}`, '');
  out.push('CONFIRMED');
  out.push(...(x.brief.length ? x.brief.map((b) => `[${b.done ? 'x' : ' '}] ${b.label}: ${b.text}${b.note ? ` (${b.note})` : ''}`) : ['Nothing confirmed yet.']), '');
  out.push('STILL OPEN');
  out.push(...(x.open.length ? x.open.map((o) => `- ${o.label} (${o.status}): ${o.detail}`) : ['Nothing open.']), '');
  if (x.boundaries) {
    out.push('SCOPE BOUNDARIES', 'Excluded by the client:', ...(x.boundaries.excluded.length ? x.boundaries.excluded.map((t) => `- "${t}"`) : ['- Nothing excluded.']), 'Needs agreement:', ...(x.boundaries.needsAgreement.length ? x.boundaries.needsAgreement.map((t) => `- ${t}`) : ['- Nothing open.']), '');
  }
  if (x.criteria?.length) out.push('DRAFT ACCEPTANCE CRITERIA', ...x.criteria.map((t) => `- ${t}`), '');
  if (x.questions) out.push('QUESTIONS FOR THE CLIENT', x.questions, '');
  if (x.trail.length) out.push('AUDIT TRAIL', ...x.trail.map((t) => `- ${t}`), '');
  out.push(x.disclaimer, '');
  return out.join('\n');
}
