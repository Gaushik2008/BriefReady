// Project readiness: is this brief ready to start work? Six dimensions, each traceable to the client's words.
// It reads labelled rows and project-type topics only; it never adds facts. The overall percentage is a
// transparent weighted average, not a probability of success, and the weights are unvalidated.
import { STATUS_SCORE } from './risk.js';

export const READINESS_METHOD =
  'Each dimension is Ready when every decision behind it is Confirmed, Partial when some are Unclear or Missing, and Open when none is stated. ' +
  'The overall percentage is a weighted average (Scope, Deadline and Budget count 3; Content and Acceptance 2; Clarity 1). ' +
  'A brief is Ready to start only when Scope, Deadline and Budget are Ready and no conflict is unresolved. ' +
  'The weights are judgement, not measured, so treat the number as a guide, not a prediction.';

const DIMENSIONS = [
  { id: 'clarity', label: 'Requirement clarity', weight: 1, decisions: ['type', 'style', 'audience'], action: 'Pin down what is being built, for whom, and the look the client wants.' },
  { id: 'scope', label: 'Scope completeness', weight: 3, decisions: ['scope'], action: 'Get the list of pages and features needed at launch.' },
  { id: 'deadline', label: 'Deadline readiness', weight: 3, decisions: ['deadline'], action: 'Get a date, and whether it is fixed or flexible.' },
  { id: 'budget', label: 'Budget readiness', weight: 3, decisions: ['budget'], action: 'Get a budget or range before quoting.' },
  { id: 'content', label: 'Content readiness', weight: 2, decisions: ['content'], action: 'Find out who supplies the text, images and logo, and when.' },
  { id: 'acceptance', label: 'Acceptance readiness', weight: 2, decisions: [], topic: 'acceptance', action: 'Agree how both sides will know the work is finished.' },
];

const CRITICAL = ['scope', 'deadline', 'budget'];

// conflicts: [{ decision }] for contradictions inside the request and unresolved conflicts from replies.
export function assessReadiness({ rows, topics = [], conflicts = [] }) {
  const dims = DIMENSIONS.map((d) => {
    const items = d.topic
      ? [topics.find((t) => t.id === d.topic) ?? { status: 'missing', quote: null }]
      : d.decisions.map((id) => rows.find((r) => r.id === id) ?? { status: 'missing', quote: null });
    const score = items.reduce((s, i) => s + (1 - STATUS_SCORE[i.status ?? 'missing']), 0) / items.length;
    const conflicted = conflicts.some((c) => d.decisions.includes(c.decision));
    let state = score >= 1 ? 'ready' : score > 0 ? 'partial' : 'open';
    if (conflicted && state === 'ready') state = 'partial';
    return {
      id: d.id,
      label: d.label,
      weight: d.weight,
      state,
      score: conflicted ? Math.min(score, 0.5) : score,
      conflicted,
      evidence: items.filter((i) => i.quote).map((i) => i.quote),
      action: conflicted ? 'Resolve the conflicting statements first.' : d.action,
    };
  });

  const total = dims.reduce((s, d) => s + d.weight, 0);
  const percent = Math.round((100 * dims.reduce((s, d) => s + d.weight * d.score, 0)) / total);
  const blockers = dims.filter((d) => CRITICAL.includes(d.id) && d.state !== 'ready').map((d) => d.label);
  const unresolved = conflicts.length;
  const ready = blockers.length === 0 && unresolved === 0 && percent >= 80;
  const verdict = ready ? 'Ready to start' : percent >= 50 ? 'Nearly ready' : 'Not ready';
  const nextActions = dims
    .filter((d) => d.state !== 'ready')
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 4)
    .map((d) => ({ label: d.label, action: d.action }));

  return { percent, verdict, ready, dimensions: dims, blockers, unresolvedConflicts: unresolved, nextActions, method: READINESS_METHOD };
}
