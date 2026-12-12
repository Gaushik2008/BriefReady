import { supportsDecision } from './support.js';

const TOKEN = /[+\-−]?\p{Sc}\s*\p{N}+(?:[.,]\p{N}+)*[\p{L}\p{M}%]*|[+\-−]?\p{N}+(?:[.,/:\-]\p{N}+)*[\p{L}\p{M}%]*|[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*|[^\s]/gu;
const GROUPED = /(?<![\d.,])(?:\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?![\d,])/g;
const DECISION_TEXT = /[\p{L}\p{N}]/u;

export function normalise(token) {
  return token.normalize('NFKC').toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(GROUPED, (number) => number.replaceAll(',', ''))
    .replace(/\s+/g, '');
}

function tokens(text) {
  return Array.from(text.matchAll(TOKEN), (match) => ({
    value: normalise(match[0]), start: match.index, end: match.index + match[0].length,
  }));
}

function locate(source, fragment, from) {
  const target = tokens(fragment);
  if (!target.some(({ value }) => DECISION_TEXT.test(value))) return -1;
  for (let index = from; index + target.length <= source.length; index++) {
    if (target.every(({ value }, offset) => value === source[index + offset].value)) {
      return index + target.length;
    }
  }
  return -1;
}

function matchQuote(quote, text, source, index) {
  const invalid = { valid: false, match: null };
  if (typeof quote !== 'string' || quote.length > text.length + 32 || !quote.trim()) return invalid;
  const exact = quote.trim().replace(/^["“](.+)["”]$/s, '$1');
  let from = index === undefined ? 0 : source.findIndex((token) => token.start === index);
  if (from < 0) return invalid;
  const fragments = locate(source, exact, from) < 0 ? exact.split(/\s*(?:…|\.{3})\s*/) : [exact];
  if (fragments.length > 2) return invalid;
  let start;
  for (const fragment of fragments) {
    const found = locate(source, fragment, from);
    if (found < 0) return invalid;
    start ??= source[found - tokens(fragment).length].start;
    from = found;
  }
  const end = source[from - 1].end;
  if (index !== undefined && start !== index) return invalid;
  const original = text.slice(start, end);
  return { valid: true, match: original === exact ? 'exact' : 'normalised', quote: original, start, end };
}

export function validateQuote(quote, text) {
  return matchQuote(quote, text, tokens(text));
}

export function validateItems(items, text) {
  const kept = [];
  const dropped = [];
  const source = tokens(text);
  for (const item of items) {
    const labelled = item?.status === 'confirmed' || item?.status === 'unclear';
    const index = item?.source === 'rules' ? item.index : undefined;
    const evidence = labelled ? matchQuote(item.quote, text, source, index) : null;
    if (!evidence?.valid) {
      dropped.push({ ...item, reason: 'quote not found in the request' });
      continue;
    }
    const support = item.source === 'llm' ? supportsDecision(item.decision, evidence.quote) : { ok: true };
    if (!support.ok) dropped.push({ ...item, reason: support.reason });
    else kept.push({ ...item, ...evidence });
  }
  return { kept, dropped, droppedCount: dropped.length };
}
