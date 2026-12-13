// Contradictions WITHIN the original request: two different deadlines, budgets or page counts, or a dark and a light theme.
// Built from the deterministic rules, so every quote is exact. It flags "which one applies?"; it never picks for the client.
import { extractRules } from './rules.js';
import { factKey } from './facts.js';

const LABEL = { deadline: 'deadline', budget: 'budget', scope: 'page or section count' };
const HEAD = { deadline: 'Deadline', budget: 'Budget', scope: 'Scope' };

export function internalConflicts(text, budgetRanges = []) {
  const out = [];
  const by = {};
  for (const it of extractRules(text)) (by[it.decision] ??= []).push(it);
  for (const decision of Object.keys(LABEL)) {
    const seen = new Map();
    const items = by[decision] ?? [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const next = items[i + 1];
      const separator = next && text.slice(it.index + it.quote.length, next.index).trim();
      const between = /\bbetween\s*$/i.test(text.slice(Math.max(0, it.index - 24), it.index));
      if (decision === 'budget' && next && (/^(?:[-–—]|to)$/i.test(separator) || (between && /^and$/i.test(separator)))) {
        budgetRanges.push(text.slice(it.index, next.index + next.quote.length));
        const key = `range:${factKey(it.quote)}:${factKey(next.quote)}`;
        seen.set(key, text.slice(it.index, next.index + next.quote.length));
        i++;
        continue;
      }
      const key = factKey(it.quote);
      if (key && !seen.has(key)) seen.set(key, it.quote);
    }
    if (seen.size >= 2) out.push({ id: `conflict-${decision}`, decision, label: HEAD[decision], quotes: [...seen.values()].slice(0, 3), kind: LABEL[decision] });
  }
  const dark = /\bdark\s+(?:theme|mode|design|background)\b/i.exec(text);
  const light = /\blight\s+(?:theme|mode|design|background)\b/i.exec(text);
  if (dark && light) out.push({ id: 'conflict-theme', decision: 'style', label: 'Style', quotes: [dark[0], light[0]], kind: 'theme' });
  return out;
}

// One P1 question per contradiction, quoting both statements.
export function conflictQuestions(conflicts) {
  return conflicts.map((c) => ({
    id: c.id,
    decision: c.decision,
    label: `${c.label} (conflict)`,
    priority: 'P1',
    status: 'unclear',
    text: `Your request mentions both ${c.quotes.map((q) => `"${q}"`).join(' and ')}. Which one applies?`,
    why: `Two different ${c.kind}s are given, so I cannot tell which one to plan for.`,
  }));
}
