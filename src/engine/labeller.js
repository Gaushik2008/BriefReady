// Phase 1, step 5: merge rules + LLM items, validate quotes, label the seven decisions,
// fill gaps as Missing ("To be confirmed"), and score the risk.
import { DECISIONS, TO_BE_CONFIRMED } from './checklist.js';
import { extractRules } from './rules.js';
import { validateItems } from './validator.js';
import { computeRisk } from './risk.js';

const RANK = { confirmed: 0, unclear: 1 };

// Specificity guard: an exact quote that supports a decision is still not enough to call it Confirmed.
// A model-proposed Confirmed deadline needs a date, duration or concrete time word; a budget needs an amount;
// a style needs something concrete, not only taste words like "modern". Otherwise it is Unclear, with the reason.
// Rule-built items are exempt: they only exist because the pattern found a date, amount or count.
const SPECIFIC_TIME = /\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b|\b(?:tomorrow|today|tonight|this|next)\s+(?:week|month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b|\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i;
const VAGUE_STYLE = /\b(?:modern|attractive|professional|clean|sleek|stylish|beautiful|good[- ]looking|premium|eye[- ]catching|classy|trendy|nice|better)\b/i;
const CONCRETE_STYLE = /\b(?:dark|light)\b|colou?rs?|theme|brand|guide|fonts?|palette|minimal|reference|similar to|\.com\b|\blike\s+[A-Z]/;

export function enforceSpecificity(item) {
  if (item.status !== 'confirmed' || item.source === 'rules') return item;
  const q = String(item.quote ?? '');
  const down = (reason) => ({ ...item, status: 'unclear', downgraded: reason });
  if (item.decision === 'deadline' && !extractRules(q).some((r) => r.decision === 'deadline') && !SPECIFIC_TIME.test(q)) {
    return down('It names no date or length of time, so a deadline cannot be confirmed from it.');
  }
  if (item.decision === 'budget' && !extractRules(q).some((r) => r.decision === 'budget')) {
    return down('It names no amount, so a budget cannot be confirmed from it.');
  }
  if (item.decision === 'style' && VAGUE_STYLE.test(q) && !CONCRETE_STYLE.test(q)) {
    return down('It is a taste word with no concrete direction (colours, theme, brand guide or example sites).');
  }
  return item;
}

// Confirmed beats Unclear; on a tie the deterministic rules item wins over the LLM item.
function better(a, b) {
  if (!b) return a;
  if (RANK[a.status] !== RANK[b.status]) return RANK[a.status] < RANK[b.status] ? a : b;
  if (a.source !== b.source) return a.source === 'rules' ? a : b;
  return b;
}

export function labelRequest(text, llmItems = []) {
  const proposed = [...extractRules(text), ...llmItems.map(enforceSpecificity)];
  const { kept, dropped, droppedCount } = validateItems(proposed, text);

  const rows = DECISIONS.map((d) => {
    const best = kept.filter((k) => k.decision === d.id).reduce((acc, k) => better(k, acc), null);
    return best
      ? { id: d.id, label: d.label, status: best.status, quote: best.quote, match: best.match, source: best.source, ...(best.downgraded ? { downgraded: best.downgraded } : {}) }
      : { id: d.id, label: d.label, status: 'missing', quote: null, text: TO_BE_CONFIRMED };
  });

  const statuses = Object.fromEntries(rows.map((r) => [r.id, r.status]));
  const counts = { confirmed: 0, unclear: 0, missing: 0 };
  for (const r of rows) counts[r.status]++;
  return { rows, statuses, counts, dropped, droppedCount, risk: computeRisk(statuses) };
}
