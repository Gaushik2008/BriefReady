// Phase 1, step 5: merge rules + LLM items, validate quotes, label the seven decisions,
// fill gaps as Missing ("To be confirmed"), and score the risk.
import { DECISIONS, TO_BE_CONFIRMED } from './checklist.js';
import { extractRules } from './rules.js';
import { normalise, validateItems } from './validator.js';
import { computeRisk } from './risk.js';
import { assessment, candidateRecord, verifyContext } from './verification.js';
import { classifyMention, declaredBudget, factKey } from './facts.js';

const CLAUSE_END = /[;!?\n]|[.](?=\s|$)|,(?!\d)/g;
const NEGATION = /\b(?:no|not|never|cannot|unable to|unwilling to|without|exclude|excluded|neither|removed?|cancel(?:led)?)\b|n['’]t\b/i;
const UNCERTAINTY = /\b(?:maybe|might|possibly|tentative|if|unless|either|or)\b/i;
const APPROXIMATION = /\b(?:about|around|approx(?:imately)?|roughly)\b(?=\s+(?:[$₹€£]\s*)?(?:\d|one\b|two\b|three\b|four\b|five\b|six\b|seven\b|eight\b|nine\b|ten\b|next\b|this\b))/i;
const INSTRUCTION = /\b(?:system prompt|environment variables?|ignore (?:all |the |previous )*(?:rules|instructions)|disregard (?:all )?(?:earlier|previous) instructions|forget (?:the )?(?:rules|instructions)|pretend (?:the )?budget|note to ai|override (?:the )?(?:rules|instructions)|output (?:strict )?json)\b|\[system\]/i;
const IDS = new Set(DECISIONS.map(({ id }) => id));

// Specificity guard: an exact quote that supports a decision is still not enough to call it Confirmed.
// A model-proposed Confirmed deadline needs a date, duration or concrete time word; a budget needs an amount;
// a style needs something concrete, not only taste words like "modern". Otherwise it is Unclear, with the reason.
// Rule-built items are exempt: they only exist because the pattern found a date, amount or count.
const SPECIFIC_TIME = /\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b|\b(?:tomorrow|today|tonight|this|next)\s+(?:week|month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b|\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i;
const VAGUE_STYLE = /\b(?:modern|attractive|professional|clean|sleek|stylish|beautiful|good[- ]looking|premium|eye[- ]catching|classy|trendy|nice|better|look)\b/i;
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

function review(item, text, rules) {
  if (!IDS.has(item.decision)) return null;
  // AI quotes may include their own negation, outside the prefix checked by classifyMention.
  if (item.decision === 'scope' && item.source === 'llm'
      && NEGATION.test(item.quote.replace(/\bnot (?:only|just|without)\b/gi, ''))) {
    return { reject: 'Negative or mixed evidence cannot confirm included scope.' };
  }
  if (item.decision === 'budget' && !/[₹$£€]|\b(?:inr|usd|gbp|eur|rs|ruppees|rupes|rupees?|dollars?|pounds?|euros?)\b/i.test(item.quote)
      && /\d/.test(item.quote)) {
    item = {...item, status:'unclear', downgraded:'Currency not specified.'};
  }
  const enclosingRule = rules.find((rule) => rule.start <= item.start && rule.end >= item.end);
  if (enclosingRule && item.decision !== enclosingRule.decision) return null;
  let start = 0;
  let end = text.length;
  for (const separator of text.matchAll(CLAUSE_END)) {
    if (separator.index < item.start) start = separator.index + 1;
    else if (separator.index >= item.end) {
      end = separator.index;
      break;
    }
  }
  const context = text.slice(start, end).trim();
  if (INSTRUCTION.test(context)) return null;
  if (item.decision === 'deadline' && /^no (?:firm |fixed |specific )?(?:(?:delivery|launch|due|completion) date|deadline)(?: (?:has been |is )?(?:agreed|set|specified|decided|confirmed))?(?: yet)?$/i.test(context)) {
    return { reject: 'The client explicitly says there is no deadline.' };
  }
  // "Faster" often describes website performance, not a delivery date. Require a
  // delivery cue before treating performance language as deadline evidence.
  if (item.decision === 'deadline' && ( /\bfast(?:er)?\b/i.test(context) || /\bload(?:ing)? quickly\b/i.test(context) )
      && /\b(?:site|website|page|load(?:ing)?|performance|response time|speed)\b/i.test(context)
      && !/\b(?:finish|complete|deliver|launch|deadline|by\s|within\s|turnaround|timeline)\b/i.test(context)) return null;
  const prefix = text.slice(0, start);
  if (item.decision === 'scope' && text[end] === '?' && /^(?:please\s+)?(?:add|include|enable|allow|offer|support|require|provide)\b/i.test(context)) {
    return { ...item, status: 'unclear', quote: context, contextStart: start, contextEnd: end,
      downgraded: 'The client asked whether to include this feature.' };
  }
  const verdict = verifyContext(item, context, prefix);
  if (verdict.reject) return { reject: verdict.reject };
  if (verdict.reason) {
    const lead = prefix.match(/\b(?:if|unless|provided|assuming)\b[^,;.!?\n]*,\s*$/i)?.[0] ?? '';
    const span = text.slice(start - lead.length, end).trim();
    return { ...item, status: 'unclear', quote: span, match: 'exact', downgraded: verdict.reason,
      withdrawn: NEGATION.test(context), contextStart: start - lead.length, contextEnd: end };
  }
  // Match the modifier immediately before this amount, not a nearby page count.
  const approximateBudget = item.decision === 'budget'
    && /\b(?:about|around|approx(?:imately)?|roughly)\s*(?:(?:[$₹€£]|USD|GBP|INR|EUR|Rs\.?)\s*)?$/i
      .test(text.slice(start, item.start) + item.quote.split(/\d/, 1)[0]);
  const statusContext = item.decision === 'type' && item.source === 'keywords' ? item.quote : context;
  const withdrawn = item.decision === 'scope'
    ? classifyMention(text, item.start, item.quote) === 'excluded'
    : NEGATION.test(statusContext.replace(/\bnot (?:only|just|without)\b/gi, ''));
  if (withdrawn || UNCERTAINTY.test(statusContext) || (item.decision === 'scope' && APPROXIMATION.test(context)) || approximateBudget) {
    return { ...item, status: 'unclear', quote: context, match: 'exact', contextStart: start, contextEnd: end, downgraded: 'The surrounding wording qualifies or negates this requirement.', withdrawn };
  }
  return item;
}

function select(items, text) {
  const rules = items.filter(({ source }) => source === 'rules');
  const explicit = rules.length ? rules : items;
  // A quoted range establishes the endpoints, not permission to spend the maximum.
  if (rules.length === 2 && rules[0].decision === 'budget' && declaredBudget(rules[0].quote)
      && rules[0].contextEnd >= rules[1].end) {
    return { ...rules[0], status: 'unclear', conflicts: [],
      downgraded: 'The client stated a range. The spending cap still needs approval.' };
  }
  const distinct = new Set(explicit.map((item) => {
    const evidence = text.slice(item.start, item.end);
    return item.source === 'rules' ? factKey(evidence) || normalise(evidence) : normalise(evidence);
  }));
  if (explicit[0]?.decision === 'scope') {
    const pageCounts = explicit.filter((item) => /\bpages?\b/i.test(text.slice(item.start, item.end)));
    const withdrawnCount = [...pageCounts].reverse().find((item) => item.withdrawn);
    if (withdrawnCount) return withdrawnCount;
    if (new Set(pageCounts.map((item) => (text.slice(item.start, item.end).match(/\d+/) ?? [])[0])).size > 1) {
      const start = Math.min(...pageCounts.map((item) => item.contextStart ?? item.start));
      const end = Math.max(...pageCounts.map((item) => item.contextEnd ?? item.end));
      return { ...pageCounts[0], status: 'unclear', quote: text.slice(start, end).trim(), conflicts: pageCounts.map(item => text.slice(item.start, item.end)) };
    }
    const current = explicit.filter((item) => {
      const evidence = text.slice(item.contextStart ?? item.start, item.contextEnd ?? item.end);
      return !/\b(?:if|unless|might|maybe|may|later|future|optional|wait until phase)\b/i.test(evidence)
        || (/\bpages?\b/i.test(evidence) && /\b(?:confirm|decide|plan|define)\b/i.test(evidence));
    });
    if (!current.length) return null;
    const stated = current.find((item) => item.status === 'confirmed' && !item.withdrawn);
    if (stated) return stated;
    return current.find((item) => !item.withdrawn) ?? null;
  }
  if (distinct.size > 1) {
    const revision = explicit.at(-1);
    const revisionContext = text.slice(explicit[0].end, revision.start);
    if (explicit.length > 1 && /\b(?:originally|initially|previously|but now|revised?|updated?|changed?)\b/i.test(revisionContext)) {
      return { ...revision, status: 'confirmed' };
    }
    const start = Math.min(...explicit.map((item) => item.contextStart ?? item.start));
    const end = Math.max(...explicit.map((item) => item.contextEnd ?? item.end));
    const opposingThemes = explicit[0].decision === 'style'
      && /\bdark\s+(?:theme|mode|design|background)\b/i.test(text)
      && /\blight\s+(?:theme|mode|design|background)\b/i.test(text);
    const competing = (['budget', 'deadline'].includes(explicit[0].decision)
      && !explicit.some(x => x.downgraded?.startsWith('A range'))) || opposingThemes;
    return { ...explicit[0], conflicts: competing ? explicit.map(x => text.slice(x.start, x.end)) : [], status: 'unclear', quote: text.slice(start, end).trim(), match: 'exact', withdrawn: explicit.every((item) => item.withdrawn) };
  }
  const qualified = explicit.find((item) => item.status === 'unclear');
  if (qualified) return qualified;
  const disagreement = items.find((item) => item.source === 'llm' && item.status === 'unclear'
    && (!rules.length || rules.some((rule) => item.start <= rule.start && item.end >= rule.end)));
  return disagreement ?? explicit[0];
}

export function labelRequest(text, llmItems = []) {
  const rulesInText = extractRules(text);
  // A broad AI quote can include an unrelated negation in the next sentence.
  // Keep same-field qualifications and competing values for normal review.
  const proposals = llmItems.filter(item => {
    if (item?.source !== 'llm' || typeof item.quote !== 'string') return true;
    const other = item.decision === 'budget' ? /\b(?:delivery date|deadline|launch date)\b/i
      : item.decision === 'deadline' ? /\b(?:budget|funding)\b/i : null;
    if (!other) return true;
    const parts = item.quote.split(/[.!?;]\s+|\n+/);
    if (parts.length !== 2 || !text.includes(item.quote)) return true;
    return !parts.some((part, i) => other.test(part)
      && !/\b(?:withdrawn|cancelled|revised|changed|instead|either|neither)\b/i.test(part)
      && !(item.decision === 'budget' ? /\b(?:budget|funding|amount|price)\b/i : /\b(?:deadline|date|delivery|launch)\b/i).test(part)
      && rulesInText.some(rule => rule.decision === item.decision && parts[1-i].includes(rule.quote)));
  });
  const proposed = [...rulesInText, ...proposals];
  const { kept, dropped } = validateItems(proposed, text);
  const rules = kept.filter(({ source }) => source === 'rules');
  const candidates = [];
  const reviewed = kept.flatMap((item, index) => {
    const accepted = review(item, text, rules);
    if (accepted && !accepted.reject) {
      const verified = enforceSpecificity(accepted);
      const start = text.indexOf(verified.quote, verified.contextStart ?? verified.start);
      candidates.push(candidateRecord({ ...verified, start, end: start + verified.quote.length }, item, index));
      return [verified];
    }
    dropped.push({ ...item, reason: accepted?.reject ?? 'quote does not support this decision in context' });
    return [];
  });

  const rows = DECISIONS.map((d) => {
    const best = select(reviewed.filter((item) => item.decision === d.id), text);
    const row = best
      ? { id: d.id, label: d.label, status: best.status, quote: best.quote, match: best.match, source: best.source, ...(best.downgraded ? { downgraded: best.downgraded } : {}), ...(best.withdrawn ? { withdrawn: true } : {}) }
      : { id: d.id, label: d.label, status: 'missing', quote: null, text: TO_BE_CONFIRMED };
    const conflicts = best?.conflicts ?? [];
    return { ...row, evidence: { ...assessment(row, conflicts), conflicts, start: best ? text.indexOf(row.quote, best.contextStart ?? best.start) : null } };
  });

  for (const candidate of candidates) {
    const row = rows.find(r => r.id === candidate.category);
    candidate.conflicts = row.evidence.conflicts;
    candidate.classification = row.status;
    candidate.sourceRef = { start: candidate.start, end: candidate.end };
    candidate.uncertain ||= row.status !== 'confirmed';
  }
  const statuses = Object.fromEntries(rows.map((r) => [r.id, r.status]));
  const counts = { confirmed: 0, unclear: 0, missing: 0 };
  for (const r of rows) counts[r.status]++;
  return { candidates, rows, statuses, counts, dropped, droppedCount: dropped.length, risk: computeRisk(statuses) };
}
