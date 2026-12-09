import { DECISIONS, TO_BE_CONFIRMED } from './decisions.js';
import { validateQuote } from './validator.js';
import { computeRisk } from './risk.js';

// items: [{ decision, status: 'confirmed'|'unclear', quote, note? }] from rules + LLM.
// Confirmed and Unclear items must carry a quote found in `text`; the rest are dropped and counted.
export function validateItems(items, text) {
  const kept = [];
  const dropped = [];
  for (const item of items) {
    const known = DECISIONS.some((d) => d.id === item.decision);
    const labelled = item.status === 'confirmed' || item.status === 'unclear';
    const check = known && labelled ? validateQuote(item.quote, text) : { valid: false, match: null };
    if (check.valid) kept.push({ ...item, match: check.match });
    else dropped.push(item);
  }
  return { kept, dropped };
}

// Every decision with no valid quote becomes Missing and reads "To be confirmed". No quote, no guess.
export function buildChecklist(items, text) {
  const { kept, dropped } = validateItems(items, text);
  const rows = DECISIONS.map((d) => {
    const mine = kept.filter((k) => k.decision === d.id);
    const pick = mine.find((k) => k.status === 'confirmed') ?? mine[0];
    return pick
      ? { id: d.id, label: d.label, status: pick.status, quote: pick.quote, match: pick.match }
      : { id: d.id, label: d.label, status: 'missing', quote: null, text: TO_BE_CONFIRMED };
  });
  const statuses = Object.fromEntries(rows.map((r) => [r.id, r.status]));
  return { rows, dropped, risk: computeRisk(statuses) };
}
