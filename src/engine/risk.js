// Risk = 100 x sum(w x s) / sum(w)  (README section 7)
import { DECISIONS, STATUSES } from './checklist.js';

export const STATUS_SCORE = Object.freeze({ confirmed: 0, unclear: 0.5, missing: 1 });

export function riskBand(score) {
  if (score <= 30) return { band: 'Low', advice: 'Ready to quote' };
  if (score <= 60) return { band: 'Medium', advice: 'Ask first' };
  return { band: 'High', advice: 'Do not quote yet' };
}

// A decision absent from `statuses` counts as missing.
export function computeRisk(statuses) {
  let weighted = 0;
  let total = 0;
  for (const d of DECISIONS) {
    const status = statuses[d.id] ?? 'missing';
    if (!STATUSES.includes(status)) throw new Error(`Unknown status "${status}" for ${d.id}`);
    weighted += d.weight * STATUS_SCORE[status];
    total += d.weight;
  }
  const score = Math.round((100 * weighted) / total);
  return { score, weighted, total, ...riskBand(score) };
}
