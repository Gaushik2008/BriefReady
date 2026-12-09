// The fixed checklist of seven decisions (deck slides 6 and 9).
// weight = cost if guessed wrong; priority = order of client questions (slide 12).
export const DECISIONS = [
  { id: 'type', label: 'Type', weight: 1, priority: 'P3' },
  { id: 'style', label: 'Style', weight: 1, priority: 'P3' },
  { id: 'deadline', label: 'Deadline', weight: 3, priority: 'P1' },
  { id: 'scope', label: 'Scope', weight: 3, priority: 'P1' },
  { id: 'budget', label: 'Budget', weight: 3, priority: 'P1' },
  { id: 'content', label: 'Content and assets', weight: 2, priority: 'P2' },
  { id: 'audience', label: 'Audience and goal', weight: 2, priority: 'P2' },
];

export const STATUSES = ['confirmed', 'unclear', 'missing'];
export const TO_BE_CONFIRMED = 'To be confirmed';
