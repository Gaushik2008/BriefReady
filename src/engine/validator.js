import { supportsDecision } from './support.js';

// Quote validator: a quote is kept only if it is found in the pasted text (deck slide 9).
export const SIMILARITY_THRESHOLD = 0.9;

export function normalise(s) {
  return String(s)
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u2018\u2019\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201F]/g, '"')
    .replace(/(\d),(?=\d)/g, '$1') // 50,000 -> 50000
    .replace(/[^\p{L}\p{N}\u20B9$\u20AC%]+/gu, ' ')
    .trim();
}

const SUFFIXES = ['ments', 'ment', 'ings', 'ing', 'ed', 's', 'ly'];

export function stem(word) {
  for (const suf of SUFFIXES) {
    if (word.length - suf.length >= 3 && word.endsWith(suf)) return word.slice(0, -suf.length);
  }
  return word;
}

function levenshtein(a, b) {
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

// Same answer as similarity(a, b) >= threshold, but cheap: a length gate rejects most windows outright, and the
// edit-distance rows stop as soon as the distance must exceed what the threshold allows. Returns 0 below it.
export function similarityAtLeast(a, b, threshold) {
  const len = Math.max(a.length, b.length);
  if (len === 0) return 1;
  const k = Math.floor((1 - threshold) * len + 1e-9);
  if (Math.abs(a.length - b.length) > k) return 0;
  const INF = k + 1;
  let prev = new Array(b.length + 1);
  let cur = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j <= k ? j : INF;
  for (let i = 1; i <= a.length; i++) {
    cur.fill(INF);
    if (i <= k) cur[0] = i;
    let rowMin = cur[0];
    const lo = Math.max(1, i - k);
    const hi = Math.min(b.length, i + k);
    for (let j = lo; j <= hi; j++) {
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      cur[j] = v > INF ? INF : v;
      if (cur[j] < rowMin) rowMin = cur[j];
    }
    if (rowMin > k) return 0;
    [prev, cur] = [cur, prev];
  }
  return prev[b.length] <= k ? 1 - prev[b.length] / len : 0;
}

export function similarity(a, b) {
  const len = Math.max(a.length, b.length);
  return len === 0 ? 1 : 1 - levenshtein(a, b) / len;
}

// Find one fragment in the text tokens at or after `from`.
// Returns { end, kind } (end = index after the last matched token) or null.
function findFragment(textTokens, fragment, from) {
  const q = normalise(fragment).split(' ').filter(Boolean);
  if (q.length === 0) return null;
  const qs = q.map(stem);
  const ts = textTokens.map(stem);

  for (let i = from; i + q.length <= textTokens.length; i++) {
    if (q.every((w, k) => textTokens[i + k] === w)) return { end: i + q.length, kind: 'exact' };
  }
  for (let i = from; i + q.length <= ts.length; i++) {
    if (qs.every((w, k) => ts[i + k] === w)) return { end: i + q.length, kind: 'exact' };
  }
  const target = q.join(' ');
  // Numbers and dates never fuzzy-match: one changed digit is a different fact, not a typo.
  if (/\d/.test(target)) return null;
  let best = null;
  for (const n of new Set([q.length, q.length + 1, q.length - 1])) {
    if (n < 1) continue;
    for (let i = from; i + n <= textTokens.length; i++) {
      const sim = similarityAtLeast(target, textTokens.slice(i, i + n).join(' '), SIMILARITY_THRESHOLD);
      if (sim >= SIMILARITY_THRESHOLD && (!best || sim > best.sim)) best = { sim, end: i + n };
    }
  }
  return best ? { end: best.end, kind: 'approximate' } : null;
}

// A quote may be up to two fragments joined by "..." (or an ellipsis); each must match, in order.
export function validateQuote(quote, text) {
  if (typeof quote !== 'string' || !quote.trim()) return { valid: false, match: null };
  const fragments = quote.split(/\s*(?:\u2026|\.{3})\s*/).filter((f) => f.trim());
  if (fragments.length === 0 || fragments.length > 2) return { valid: false, match: null };

  const tokens = normalise(text).split(' ').filter(Boolean);
  let from = 0;
  let match = 'exact';
  for (const f of fragments) {
    const found = findFragment(tokens, f, from);
    if (!found) return { valid: false, match: null };
    if (found.kind === 'approximate') match = 'approximate';
    from = found.end;
  }
  return { valid: true, match };
}

// Validate a list of proposed items (from rules and the LLM) against the pasted text.
// Only Confirmed and Unclear items carry quotes; anything whose quote is not found is dropped and counted.
export function validateItems(items, text) {
  const kept = [];
  const dropped = [];
  for (const item of items) {
    const labelled = item.status === 'confirmed' || item.status === 'unclear';
    const check = labelled ? validateQuote(item.quote, text) : { valid: false, match: null };
    if (!check.valid) {
      dropped.push({ ...item, reason: 'quote not found in the request' });
      continue;
    }
    // The quote exists; it must also support the decision it is attached to (AI items only).
    const support = item.source === 'llm' ? supportsDecision(item.decision, item.quote) : { ok: true };
    if (!support.ok) dropped.push({ ...item, reason: support.reason });
    else kept.push({ ...item, match: check.match });
  }
  return { kept, dropped, droppedCount: dropped.length };
}
