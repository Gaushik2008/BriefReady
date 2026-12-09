// Phase 1, step 5: merge rules + LLM items, validate quotes, label the seven decisions,
// fill gaps as Missing ("To be confirmed"), and score the risk.
import { DECISIONS, TO_BE_CONFIRMED } from './checklist.js';
import { extractRules } from './rules.js';
import { validateItems } from './validator.js';
import { computeRisk } from './risk.js';

const RANK = { confirmed: 0, unclear: 1 };

// Confirmed beats Unclear; on a tie the deterministic rules item wins over the LLM item.
function better(a, b) {
  if (!b) return a;
  if (RANK[a.status] !== RANK[b.status]) return RANK[a.status] < RANK[b.status] ? a : b;
  if (a.source !== b.source) return a.source === 'rules' ? a : b;
  return b;
}

export function labelRequest(text, llmItems = []) {
  const proposed = [...extractRules(text), ...llmItems];
  const { kept, dropped, droppedCount } = validateItems(proposed, text);

  const rows = DECISIONS.map((d) => {
    const best = kept.filter((k) => k.decision === d.id).reduce((acc, k) => better(k, acc), null);
    return best
      ? { id: d.id, label: d.label, status: best.status, quote: best.quote, match: best.match, source: best.source }
      : { id: d.id, label: d.label, status: 'missing', quote: null, text: TO_BE_CONFIRMED };
  });

  const statuses = Object.fromEntries(rows.map((r) => [r.id, r.status]));
  const counts = { confirmed: 0, unclear: 0, missing: 0 };
  for (const r of rows) counts[r.status]++;
  return { rows, statuses, counts, dropped, droppedCount, risk: computeRisk(statuses) };
}
