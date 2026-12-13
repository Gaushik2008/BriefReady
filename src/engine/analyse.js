// Client-side pipeline: call /api/extract, then label with rules + validator.
// If the AI step fails, the deterministic rules still run and the user is told.
import { labelRequest } from './labeller.js';
import { vagueItems } from './vague.js';
import { keywordExtract } from './keywords.js';
import { detectProjectType } from './projectTypes.js';
import { readItems } from './extraction.js';

export const MAX_INPUT_CHARS = 4000;
export const TIMEOUT_MS = 25000;
const FALLBACK_NOTICE =
  'AI extraction is unavailable right now. Showing the exact numbers and dates found by rules only, plus vague words flagged by keyword checks.';

function cleanInput(text) {
  const clean = String(text ?? '').trim();
  if (!clean) throw new Error('Paste a client request first.');
  if (clean.length > MAX_INPUT_CHARS) throw new Error(`Request is too long (max ${MAX_INPUT_CHARS} characters).`);
  return clean;
}

// Vague words as Unclear, plus a type only when the client wrote a specific phrase such as "online store" or "portfolio".
// Generic "website" and "AI" are left to the AI. Never confirms anything else and never infers.
function keywordItems(clean) {
  const items = [...vagueItems(clean), ...keywordExtract(clean)];
  const t = detectProjectType(clean);
  if (t && t.id !== 'ai' && t.id !== 'website') items.push({ decision: 'type', status: 'confirmed', quote: t.quote, source: 'keywords' });
  return items;
}

// Instant read with no network: exact numbers, dates and keywords. The app shows this at once and refines it when the AI answers.
export function analyseFast(text) {
  const clean = cleanInput(text);
  return { text: clean, notice: null, ...labelRequest(clean, keywordItems(clean)) };
}

function addUncoveredKeywordItems(text, llmItems) {
  const aiDecisions = new Set(llmItems.map((item) => item.decision));
  return [...keywordItems(text).filter((item) => !aiDecisions.has(item.decision)), ...llmItems];
}

// Successful AI answers for a text already checked in this tab, so a repeat is instant. Memory only; cleared on reload.
const CACHE_MAX = 20;
const cache = new Map();
export function clearAnalysisCache() {
  cache.clear();
}

export async function analyse(text, { fetchImpl = fetch, endpoint = '/api/extract', timeoutMs = TIMEOUT_MS } = {}) {
  const clean = cleanInput(text);
  if (cache.has(clean)) {
    const cached = cache.get(clean);
    const result = labelRequest(clean, addUncoveredKeywordItems(clean, cached.items));
    return { text: clean, notice: null, ...result, droppedCount: result.droppedCount + cached.droppedCount };
  }

  let llmItems = [];
  let serverDroppedCount = 0;
  let notice = null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: clean }),
      signal: ctrl.signal,
    });
    if (res.ok) {
      const payload = await res.json();
      llmItems = readItems(payload?.items);
      serverDroppedCount = Number.isSafeInteger(payload?.droppedCount) && payload.droppedCount > 0 ? payload.droppedCount : 0;
      if (serverDroppedCount > 0 && llmItems.length === 0) throw new Error('No provider items passed validation');
      cache.set(clean, { items: llmItems, droppedCount: serverDroppedCount });
      if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
    } else if (res.status === 429 || res.status === 413 || res.status === 400) {
      const msg = (await res.json().catch(() => ({}))).error;
      throw Object.assign(new Error(msg || 'The request was rejected.'), { fatal: true });
    } else {
      notice = FALLBACK_NOTICE;
    }
  } catch (e) {
    if (e.fatal) throw e;
    notice = FALLBACK_NOTICE; // network error, timeout or unreadable reply: keep working without the AI
  } finally {
    clearTimeout(timer);
  }
  if (notice) llmItems = keywordItems(clean);
  const result = labelRequest(clean, notice ? llmItems : addUncoveredKeywordItems(clean, llmItems));
  return { text: clean, notice, ...result, droppedCount: result.droppedCount + serverDroppedCount };
}
