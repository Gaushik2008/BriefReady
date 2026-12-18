import { budgetHint } from './budgetHint.js';
// Phase 2, steps 4 and 5: one client question per Unclear or Missing decision (README section 10),
// ordered P1 > P2 > P3 (Type, which has no priority, last), plus copy-ready text.
import { DECISIONS, PRIORITY_ORDER } from './checklist.js';

const TEXT = {
  deadline: 'By what date must this be live, and is that date fixed (an event, a launch) or flexible?',
  scope: 'Which pages, screens or features should be included in the first release?',
  budget: 'What budget range have you set for this project?',
  content: 'Do you already have the text, logo and photos, or should I create or source them?',
  audience: 'Who will use it, and what should a visitor do on it: call, book, buy?',
  type: 'What kind of project is this: for example a website, an online store, an app?',
};

const WHY = {
  deadline: 'The deadline decides how much can be built and what it costs.',
  scope: 'Scope is the main driver of effort; unlisted features become unpaid extras.',
  budget: 'It tells me whether the project is viable before I quote.',
  content: 'Assigning ownership lets us plan when the text and images will be ready.',
  audience: 'Who uses it and what they should do shapes the whole structure.',
  type: 'Everything else depends on what is being built.',
  style: 'Words like "modern" mean different things to different people.',
};

function styleQuestion(quote) {
  const lead = quote ? `You said "${quote}": ` : '';
  return quote
    ? `${lead}can you share a design you like and tell me what you like about it?`
    : 'Can you share a design you like and tell me what you like about it?';
}

// Core questions (one per Unclear or Missing decision) plus optional type-specific `extra` questions.
// Order: P1, then P2, then P3, then unprioritised; core questions come first within the same priority.
export function buildQuestions(rows, extra = []) {
  const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
  const rank = (p) => (p ? PRIORITY_ORDER.indexOf(p) : PRIORITY_ORDER.length);
  const covered = new Set(extra.map(({ decision }) => decision));
  const core = DECISIONS.filter((d) => !covered.has(d.id) && (byId[d.id]?.status ?? 'missing') !== 'confirmed').map((d) => ({
    id: d.id,
    label: d.label,
    priority: d.priority,
    status: byId[d.id]?.status ?? 'missing',
    text: d.id === 'style' ? styleQuestion(byId.style?.quote) : budgetHint(byId[d.id]) ?? TEXT[d.id],
    why: WHY[d.id] ?? null,
  }));
  return [...core, ...extra]
    .map((q, order) => ({ q, order }))
    .sort((a, b) => rank(a.q.priority) - rank(b.q.priority) || a.order - b.order)
    .map(({ q }) => q);
}

// Plain text the user can paste into email or WhatsApp as it is.
export function formatQuestions(questions, { onlyP1 = false } = {}) {
  const list = onlyP1 ? questions.filter((q) => q.priority === 'P1') : questions;
  if (list.length === 0) return '';
  const lines = list.map((q, i) => `${i + 1}. ${q.label}: ${q.text}`);
  return ['Hi, a few quick questions before I send a quote:', '', ...lines, '', 'Thank you!'].join('\n');
}
