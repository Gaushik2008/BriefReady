// Phase 2, steps 4 and 5: one client question per Unclear or Missing decision (README section 10),
// ordered P1 > P2 > P3 (Type, which has no priority, last), plus copy-ready text.
import { DECISIONS, PRIORITY_ORDER } from './checklist.js';

const TEXT = {
  deadline: 'By what date must this be live, and is that date fixed (an event, a launch) or flexible?',
  scope: 'Which pages and features are needed at launch: for example contact form, online payments, blog, login?',
  budget: 'What budget range have you set for this project?',
  content: 'Do you already have the text, logo and photos, or should I create or source them?',
  audience: 'Who will use it, and what should a visitor do on it: call, book, buy?',
  type: 'What kind of project is this: for example a website, an online store, an app?',
};

function styleQuestion(quote) {
  const lead = quote ? `You said "${quote}": ` : '';
  return `${lead}can you share two or three sites you like, or one you dislike?`;
}

export function buildQuestions(rows) {
  const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
  const rank = (d) => (d.priority ? PRIORITY_ORDER.indexOf(d.priority) : PRIORITY_ORDER.length);
  return DECISIONS.filter((d) => (byId[d.id]?.status ?? 'missing') !== 'confirmed')
    .map((d, order) => ({ d, order }))
    .sort((a, b) => rank(a.d) - rank(b.d) || a.order - b.order)
    .map(({ d }) => ({
      id: d.id,
      label: d.label,
      priority: d.priority,
      status: byId[d.id]?.status ?? 'missing',
      text: d.id === 'style' ? styleQuestion(byId.style?.quote) : TEXT[d.id],
    }));
}

// Plain text the user can paste into email or WhatsApp as it is.
export function formatQuestions(questions, { onlyP1 = false } = {}) {
  const list = onlyP1 ? questions.filter((q) => q.priority === 'P1') : questions;
  if (list.length === 0) return '';
  const lines = list.map((q, i) => `${i + 1}. ${q.label}: ${q.text}`);
  return ['Hi, a few quick questions before I send a quote:', '', ...lines, '', 'Thank you!'].join('\n');
}
