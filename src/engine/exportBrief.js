// Phase 3, step 5: export the brief as Markdown or plain text, including the audit trail.
// Built only from what the app already holds: client words, confirmed lines, open gaps, questions.
// Nothing is invented and nothing is sent anywhere; the user downloads and sends it themselves.
import { formatQuestions } from './questions.js';

const WORD = { confirmed: 'Confirmed', unclear: 'Unclear', missing: 'Missing' };

export function buildExport({ request, rows, risk, brief, questions, trail, generatedAt }) {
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
    questions: formatQuestions(questions),
    trail: trail.map((t) => `${t.text}${t.undone ? ' (undone)' : ''}${t.quote && !t.undone ? ` ["${t.quote}"]` : ''}`),
    disclaimer: 'A draft to start the conversation, not a contract. Check every line before you quote.',
  };
}

export function toMarkdown(x) {
  const out = [`# ${x.title}`, ''];
  if (x.generatedAt) out.push(`Generated: ${x.generatedAt}`, '');
  out.push('## Client request', '', ...x.request.split('\n').map((l) => `> ${l}`), '');
  out.push(`**Risk score:** ${x.risk}`, '');
  out.push('## Confirmed', '');
  out.push(...(x.brief.length ? x.brief.map((b) => `- [${b.done ? 'x' : ' '}] **${b.label}:** ${b.text}${b.note ? ` _(${b.note})_` : ''}`) : ['_Nothing confirmed yet._']), '');
  out.push('## Still open', '');
  out.push(...(x.open.length ? x.open.map((o) => `- **${o.label}** (${o.status}): ${o.detail}`) : ['_Nothing open._']), '');
  if (x.questions) out.push('## Questions for the client', '', '```', x.questions, '```', '');
  if (x.trail.length) out.push('## Audit trail', '', ...x.trail.map((t) => `- ${t}`), '');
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
  if (x.questions) out.push('QUESTIONS FOR THE CLIENT', x.questions, '');
  if (x.trail.length) out.push('AUDIT TRAIL', ...x.trail.map((t) => `- ${t}`), '');
  out.push(x.disclaimer, '');
  return out.join('\n');
}
