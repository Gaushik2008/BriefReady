// Phase 1, step 1: the fixed checklist of seven decisions (README sections 6 and 7).
// weight (w) = cost if guessed wrong; priority = order of client questions (section 10).

export const DECISIONS = Object.freeze([
  { id: 'type', label: 'Type', weight: 1, priority: null },
  { id: 'style', label: 'Style', weight: 1, priority: 'P3' },
  { id: 'deadline', label: 'Deadline', weight: 3, priority: 'P1' },
  { id: 'scope', label: 'Scope', weight: 3, priority: 'P1' },
  { id: 'budget', label: 'Budget', weight: 3, priority: 'P1' },
  { id: 'content', label: 'Content and assets', weight: 2, priority: 'P2' },
  { id: 'audience', label: 'Audience and goal', weight: 2, priority: 'P2' },
].map(Object.freeze));

export const STATUSES = Object.freeze(['confirmed', 'unclear', 'missing']);
export const TO_BE_CONFIRMED = 'To be confirmed';
export const PRIORITY_ORDER = Object.freeze(['P1', 'P2', 'P3']);

export const TOTAL_WEIGHT = DECISIONS.reduce((sum, d) => sum + d.weight, 0);

export function getDecision(id) {
  const d = DECISIONS.find((x) => x.id === id);
  if (!d) throw new Error(`Unknown decision "${id}"`);
  return d;
}

// Every decision starts Missing: no quote, no guess.
export function emptyChecklist() {
  return DECISIONS.map((d) => ({
    id: d.id,
    label: d.label,
    status: 'missing',
    quote: null,
    text: TO_BE_CONFIRMED,
  }));
}

// One client question per Unclear or Missing decision, ordered P1 > P2 > P3, then Type (no priority) last.
export function questionOrder(statuses) {
  const rank = (d) => (d.priority ? PRIORITY_ORDER.indexOf(d.priority) : PRIORITY_ORDER.length);
  return DECISIONS.filter((d) => (statuses[d.id] ?? 'missing') !== 'confirmed').sort((a, b) => rank(a) - rank(b));
}
