import { declaredBudget } from './facts.js';
// Keep the client's literal evidence separate from the formatted amount.
export function budgetHint(row) {
  if (row?.id !== 'budget' || row.status !== 'unclear' || row.withdrawn || row.evidence?.conflicts?.length) return null;
  const q = row.quote || '';
  const bounds = declaredBudget(q);
  if (bounds) return `Is ${bounds[1].quote} the approved spending cap for the ${bounds[0].quote} to ${bounds[1].quote} range?`;
  if (/\b(?:between|to|or)\b|[–—-]/i.test(q) && /\d.*\D+.*\d/.test(q))
    return 'What spending limit should we use for this range?';
  if (/\b(?:under|below|up to|at most|no more than)\b/i.test(q)) return 'Is this a firm spending cap?';
  if (/\b(?:around|about|roughly|approx(?:imately)?)\b/i.test(q)) return 'How much flexibility is there in this estimate?';
  const m = q.match(/^(?:budget\s*(?:(?:is|of)\s+|:\s*)?)?(\d[\d,]*(?:\.\d+)?)\s*(k|thousands?|lakhs?|lacs?|crores?|million|m)?(?:\s+budget)?[.!]?$/i);
  if (!m) return null;
  const unit = m[2]?.toLowerCase() || '';
  const scale = /^(k|thousand)/.test(unit) ? 1000 : /^la/.test(unit) ? 100000 : /^crore/.test(unit) ? 10000000 : unit ? 1000000 : 1;
  const value = Number(m[1].replaceAll(',', '')) * scale;
  if (!Number.isFinite(value)) return null;
  return 'Which currency applies to the stated amount of ' + value.toLocaleString('en-US',{maximumFractionDigits:6}) + '?';
}
