// Evidence labels, per-decision explanations, risk factors and brief completeness.
// Everything here is derived from the labelled rows; it adds explanation, never new facts.
// BriefReady never infers a requirement, so there is no "Inferred" label: the client either said it or did not.
import { DECISIONS } from './checklist.js';
import { STATUS_SCORE } from './risk.js';

export const METHODOLOGY =
  'Risk score = 100 × Σ(weight × gap) ÷ Σ weight. The gap is 0 for Confirmed, 0.5 for Unclear and 1 for Missing. ' +
  'Weights reflect the cost of guessing wrong: Deadline, Scope and Budget 3; Content and Audience 2; Type and Style 1. ' +
  'It is a transparent estimate of how much is still unknown, not a measured probability that the project fails, ' +
  'and the weights have not yet been validated against real projects.';

const WHY = {
  type: 'Without the project type, nothing else can be sized.',
  style: 'Words like "modern" mean different things to different people, so design rounds can multiply.',
  deadline: 'The deadline decides how much can be built and what it costs; a vague one invites a dispute at delivery.',
  scope: 'Scope is the main driver of effort; unlisted pages and features turn into unpaid extras.',
  budget: 'Without a budget you cannot tell whether the project is viable, and a quote can miss badly.',
  content: 'If it is unclear who supplies text, images and logos, the project stalls or the cost grows.',
  audience: 'Who uses it and what they should do decides the structure of the whole site.',
};

const ACTION = {
  type: 'Ask what kind of project this is.',
  style: 'Ask for example sites the client likes and dislikes.',
  deadline: 'Ask for a date and whether it is fixed or flexible.',
  scope: 'Ask for the list of pages and features needed at launch.',
  budget: 'Ask for a budget range before quoting.',
  content: 'Ask who provides text, images and logo.',
  audience: 'Ask who the users are and what action they should take.',
};

export function evidenceLabel(row) {
  if (row.status === 'confirmed') return row.match === 'approximate' ? 'Partially supported' : 'Explicitly stated';
  if (row.status === 'unclear') return 'Partially supported';
  return 'Not specified';
}

// Plain-language explanation shown by the evidence inspector.
export function explainRow(row) {
  const why = WHY[row.id] ?? '';
  if (row.status === 'confirmed') {
    const how = row.match === 'approximate' ? 'A close match for' : 'The client wrote';
    return {
      label: evidenceLabel(row),
      summary: `${how} “${row.quote}”, which states this precisely enough to act on.`,
      why: row.match === 'approximate' ? 'The match is approximate, so check the original wording before relying on it.' : null,
    };
  }
  if (row.status === 'unclear') {
    return {
      label: evidenceLabel(row),
      summary: row.downgraded
        ? `The client wrote “${row.quote}”. ${row.downgraded}`
        : `The client touched on this (“${row.quote}”) but not precisely enough to build or price.`,
      why,
    };
  }
  return {
    label: evidenceLabel(row),
    summary: 'The request says nothing about this. BriefReady does not guess, so it stays "To be confirmed".',
    why,
  };
}

const LEVEL = (c) => (c >= 2.5 ? 'High' : c >= 1 ? 'Medium' : 'Low');

// Open decisions ranked by how much they add to the score, each with the reason and the way to reduce it.
export function riskFactors(rows) {
  return DECISIONS.map((d) => {
    const row = rows.find((r) => r.id === d.id);
    const status = row?.status ?? 'missing';
    const contribution = d.weight * STATUS_SCORE[status];
    return { id: d.id, label: d.label, status, quote: row?.quote ?? null, contribution, level: LEVEL(contribution), weight: d.weight };
  })
    .filter((f) => f.status !== 'confirmed')
    .sort((a, b) => b.contribution - a.contribution || b.weight - a.weight)
    .map((f) => ({
      ...f,
      reason: f.status === 'missing' ? `Not mentioned. ${WHY[f.id]}` : `Stated vaguely (“${f.quote}”). ${WHY[f.id]}`,
      reduce: ACTION[f.id],
    }));
}

// Completeness is the share of the seven decisions that are pinned down (Unclear counts half),
// and a brief is only "ready to quote" when Deadline, Scope and Budget are all Confirmed.
export function completeness(rows) {
  let have = 0;
  let total = 0;
  for (const d of DECISIONS) {
    const s = rows.find((r) => r.id === d.id)?.status ?? 'missing';
    have += d.weight * (1 - STATUS_SCORE[s]);
    total += d.weight;
  }
  const percent = Math.round((100 * have) / total);
  const blockers = DECISIONS.filter((d) => d.priority === 'P1' && (rows.find((r) => r.id === d.id)?.status ?? 'missing') !== 'confirmed').map((d) => d.label);
  const level = blockers.length === 0 && percent >= 80 ? 'Ready to quote' : percent >= 50 ? 'Getting there' : 'Not ready';
  return { percent, level, blockers };
}
