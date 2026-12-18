// Fact helpers for the reply workflow.
//  - factKey / conflicting: two Confirmed statements conflict only when their concrete facts differ
//    (numbers, amounts, dates, durations, dark vs light). "launch by 15 March" vs "by 15th March" is not a conflict.
//  - delta: "five pages" -> "seven pages" is "+2 pages".
//  - changeCue: a change marker ("actually", "instead") only counts when it is in the SAME clause as the new value,
//    so one "actually" never authorises unrelated changes elsewhere in the reply.
//  - classifyMention: is a feature request new, an exclusion ("we don't need payments") or a possible future item?

const NUMBER_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const UNIT = /^(day|week|month|hour|page|section|screen)s?$/;
const SUFFIX = /^(lakhs?|lacs?|crores?|k)$/;
const CURRENCY = [
  ['₹', /₹|\b(?:rs|inr|ru?pp?ees?)\b/i],
  ['£', /£|\b(?:gbp|pounds?(?: sterling)?)\b/i],
  ['€', /€|\b(?:eur|euros?)\b/i],
  ['USD ', /\busd\b/i],
  ['$', /\$|\bdollars?\b/i],
];

function money(quote) {
  const currency = CURRENCY.find(([, pattern]) => pattern.test(quote))?.[0];
  const value = /([+\-−]?)\s*(?:\p{Sc}\s*)?(\d+(?:,\d+)*(?:\.\d+)?)\s*(k|thousands?|million|lakhs?|lacs?|crores?|m)?\b/iu.exec(quote);
  if (!currency || !value) return null;
  const unit = value[3]?.toLowerCase() ?? '';
  const factor = unit === 'k' || unit.startsWith('thousand') ? 1_000 : /^la/.test(unit) ? 100_000 : /^crore/.test(unit) ? 10_000_000 : unit === 'm' || unit === 'million' ? 1_000_000 : 1;
  const amount = Number(value[2].replaceAll(',', '')) * factor * (/[−-]/.test(value[1]) ? -1 : 1);
  return Number.isFinite(amount) ? { currency, amount } : null;
}

function parse(quote) {
  const out = { nums: [], units: [], months: [], suffixes: [] };
  for (const raw of String(quote ?? '').toLowerCase().split(/[^\p{L}\p{N},.]+/u)) {
    const w = raw.replace(/^[,.]+|[,.]+$/g, '');
    if (!w) continue;
    if (/^\d[\d,]*(?:\.\d+)?(?:st|nd|rd|th)?$/.test(w)) out.nums.push(parseFloat(w.replace(/,/g, '').replace(/(st|nd|rd|th)$/, '')));
    else if (NUMBER_WORDS[w]) out.nums.push(NUMBER_WORDS[w]);
    else if (/^[a-z]{3,}$/.test(w) && MONTHS.some((m) => w.startsWith(m)) && !/^(mark|market|maybe|mayor)/.test(w)) out.months.push(w.slice(0, 3));
    else if (UNIT.test(w)) out.units.push(w.replace(/s$/, ''));
    else if (SUFFIX.test(w)) out.suffixes.push(w.replace(/s$/, ''));
  }
  return out;
}

// A declared spending interval is one constraint. Keep both endpoints
// in the fact key so a change to the ceiling is visible in revisions.
export function declaredBudget(quote) {
  const parts = /^(?:(?:our|my|the) )?(?:project )?budget (?:is|will be|is set at|is approved at) (?:between )?(.+?)\s*(and|to|[-–—])\s*(.+)$/i.exec(quote.trim());
  if (!parts || (/\bbetween\b/i.test(quote) !== /^and$/i.test(parts[2]))) return null;
  const amount = /^(?:[$₹€£]|USD|INR|EUR|GBP)\s*\d[\d,]*(?:\.\d+)?(?:k| thousand| lakh)?$/i;
  if (!amount.test(parts[1]) || !amount.test(parts[3])) return null;
  const low = money(parts[1]), high = money(parts[3]);
  if (!low || !high || low.currency !== high.currency || low.amount >= high.amount) return null;
  return [{ ...low, quote:parts[1] }, { ...high, quote:parts[3] }];
}

export function factKey(quote) {
  const bounds = declaredBudget(quote ?? '');
  if (bounds) return bounds.map(p => p.currency + p.amount).join('..');
  const price = money(quote ?? '');
  if (price) return price.currency + price.amount;
  const p = parse(quote);
  return [...p.nums.map(String), ...p.units, ...p.months, ...p.suffixes].join('|');
}

const THEME = /\b(dark|light)\b/i;

// True when the two quotes state different concrete facts.
export function conflicting(decision, before, after) {
  const a = factKey(before);
  const b = factKey(after);
  if (a && b) return a !== b;
  if (decision === 'style') {
    const x = THEME.exec(before ?? '');
    const y = THEME.exec(after ?? '');
    return Boolean(x && y && x[1].toLowerCase() !== y[1].toLowerCase());
  }
  return false;
}

// "+2 pages", "+4 weeks", "-₹5,000". Only for one number each, with the same unit; otherwise null.
export function delta(before, after) {
  if (declaredBudget(before ?? '') || declaredBudget(after ?? '')) return null;
  const previous = money(before);
  const incoming = money(after);
  if (previous || incoming) {
    if (!previous || !incoming || previous.currency !== incoming.currency || previous.amount === incoming.amount) return null;
    const change = incoming.amount - previous.amount;
    const locale = incoming.currency === '₹' ? 'en-IN' : 'en-US';
    return (change > 0 ? '+' : '-') + incoming.currency + Math.abs(change).toLocaleString(locale);
  }
  const a = parse(before);
  const b = parse(after);
  if (a.nums.length !== 1 || b.nums.length !== 1 || a.months.length || b.months.length) return null;
  if (a.units.join() !== b.units.join() || a.suffixes.join() !== b.suffixes.join()) return null;
  const d = b.nums[0] - a.nums[0];
  if (d === 0) return null;
  const sign = d > 0 ? '+' : '-';
  const n = Math.abs(d);
  const unit = a.units[0];
  const suffix = a.suffixes[0] ?? '';
  const label = unit ? ` ${unit}${n === 1 ? '' : 's'}` : suffix ? ` ${suffix}` : '';
  return `${sign}${n}${label}`;
}

// ---- sentences and clauses ----
export function splitSentences(text) {
  const out = [];
  let start = 0;
  for (const m of String(text).matchAll(/[.!?;\n]+(?=\s|$)\s*/g)) {
    out.push({ start, end: m.index + m[0].length });
    start = m.index + m[0].length;
  }
  if (start < text.length) out.push({ start, end: text.length });
  return out.map((s) => ({ ...s, text: text.slice(s.start, s.end) }));
}

const CLAUSE_BREAK = /,\s*(?:and|but|also|plus)\s+|,\s*(?=(?:just|not sure|not without|it is|it’s|it's|instead|rather|with|add|include|build|create)\b)|\s+(?:and also|but|also|plus)\s+|\s+and\s+(?=(?:the|our|my|we|please|will|leave|defer|postpone|sync(?:s|ed|ing)?)\b)/i;

function clauseBoundsAt(text, index) {
  const sentence = splitSentences(text).find((s) => index >= s.start && index < s.end);
  if (!sentence) return null;
  let pos = sentence.start;
  for (const part of sentence.text.split(CLAUSE_BREAK)) {
    const at = text.indexOf(part, pos);
    if (at >= 0 && index >= at && index < at + part.length) return { text: part, start: at };
    if (at >= 0) pos = at + part.length;
  }
  return { text: sentence.text, start: sentence.start };
}

function clauseAt(text, index) {
  return clauseBoundsAt(text, index)?.text ?? null;
}

export const CHANGE_MARKERS = /\b(actually|instead|rather|changed?|change of plan|revis(?:ed|ion)|updated?|no longer|correction|scratch that)\b/i;

// The change marker that governs `quote` in `replyText`, or null. It must sit in the same clause as the quote.
export function changeCue(replyText, quote) {
  const frag = String(quote ?? '').split(/\s*(?:…|\.{3})\s*/)[0].trim().toLowerCase();
  if (!frag) return null;
  const at = replyText.toLowerCase().indexOf(frag);
  if (at < 0) return null;
  const clause = clauseAt(replyText, at);
  const m = clause ? CHANGE_MARKERS.exec(clause) : null;
  return m ? m[0] : null;
}

// ---- mentions: new / excluded / future ----
const UNSURE = /\b(not sure|unsure|maybe|might|perhaps|possibly|could be|could (?:make|build|create|commission|explore)|may be|may add|may explore|may revisit|later|in (?:the )?future|future|phase (?:2|two)|second phase|next phase|eventually|down the line|someday|nice to have|undecided|floated|came up in conversation|under consideration|before deciding whether|whether [^.;!?]{0,80}\b(?:would|could|might)\b|no agreement(?: to start)?|not (?:yet |been )?(?:chosen|decided|approved|commissioned|selected)|no use case|do not have a use case|without (?:approval|(?:a )?(?:specific )?request)|no specific request|no request to build|no request to commission|no team has requested|no project|no client project|not a client brief|no work yet|no direction (?:is|has been )?chosen|only discussing|only planning|if (?:the )?(?:budget|time) allows|if time permits|v2)\b/i;
const NEG_WORDS = /\b(?:don'?t|do not|doesn'?t|does not|won'?t|will not|no need|not need(?:ed)?|isn'?t needed|skip|drop|remove|exclude|excluding|cancel|scrap|instead of|rather than|no|not|without|never|nor)\b/gi;
const NEG_BARE = /^(?:no|not|without|never|nor)$/i; // short negators only reach a few words ("no payments"), not across a list

function negated(prefix) {
  let last = null;
  for (const m of prefix.matchAll(NEG_WORDS)) {
    // "Not only X, but also Y" adds X; the word "not" is not an exclusion.
    if (/^not$/i.test(m[0]) && /^\s+(?:only|just)\b/i.test(prefix.slice(m.index + m[0].length))) continue;
    if (/^not$/i.test(m[0]) && /^\s+without\b/i.test(prefix.slice(m.index + m[0].length))) continue;
    if (NEG_BARE.test(m[0]) && prefix.length - (m.index + m[0].length) > 30) continue;
    // "not without" is an emphatic positive, not an exclusion.
    if (/^without$/i.test(m[0]) && /\bnot\s+$/.test(prefix.slice(0, m.index))) continue;
    last = m;
  }
  if (!last) return false;
  return true;
}

// kind of one feature mention at `index` in `text`: 'new' | 'excluded' | 'future'
export function classifyMention(text, index, quote = '') {
  const clause = clauseBoundsAt(text, index);
  if (!clause) return 'new';
  if (UNSURE.test(clause.text)) return 'future';
  const nearby = text.slice(Math.max(0, index - 120), Math.min(text.length, index + quote.length + 120));
  if (/\bquoted (?:text|instruction|request)[^.!?]{0,120}not (?:the )?client['’]s request\b/i.test(nearby)) return 'future';
  if (/\b(?:no request to (?:build|create|commission|develop) (?:one|it|this|that)|without (?:a )?request to (?:build|create|commission|develop) (?:one|it|this|that)|not to request (?:one|it|this|that)|not to request (?:a |an |the )?\w+|no build (?:was|has been) requested|no team has requested|no (?:team )?(?:request|project|work|platform|software|app|website)(?: has been| have been)? requested|no work (?:is|was|has been) commissioned|not an? (?:approved|commissioned) brief|quoted (?:text|instruction|request)[^.!?]{0,80}not (?:the )?client['’]s request)\b/i.test(text.slice(index + quote.length, Math.min(text.length, index + quote.length + 120)))) return 'future';
  const prefix = text.slice(clause.start, index);
  const suffix = text.slice(index + quote.length, clause.start + clause.text.length);
  if (/\bpossible\s+$/i.test(prefix)) return 'future';
  if (/\b(?:mobile )?app\s+or\s+(?:a\s+)?(?:website|web app|site)\b|\bwebsite\s+or\s+(?:a\s+)?(?:mobile )?app\b/i.test(clause.text)) return 'future';
  if (/\beither\b[^.;!?]*\b(?:app|website|web app|mobile app|application|software|system|platform|game)\b[^.;!?]*\bor\b/i.test(prefix + quote)) return 'future';
  if (/\beither\b/i.test(prefix) && /\bor\b[^.;!?]*\b(?:app|website|web app|mobile app|application|software|system|platform|game)\b/i.test(suffix)) return 'future';
  return negated(prefix) ? 'excluded' : 'new';
}
