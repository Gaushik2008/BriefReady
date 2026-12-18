import { activeText, featureSpan } from './intent.js';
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

// Vague words as Unclear, plus a type whenever the client named one ("website", "online store", "portfolio").
// Generic "AI" is left to the AI; a stated "website" confirms the type. Never confirms anything else and never infers.
function keywordItems(clean) {
  const active = activeText(clean);
  const items = [...vagueItems(clean), ...keywordExtract(active)];
  const span = featureSpan(clean);
  if (span) items.unshift({ decision: 'scope', status: 'confirmed', quote: span, source: 'keywords' });
  const t = detectProjectType(clean);
  if (t) items.push({ decision: 'type', status: 'confirmed', quote: t.quote, source: 'keywords' });
  return items;
}

// Instant read with no network: exact numbers, dates and keywords. The app shows this at once and refines it when the AI answers.
export function analyseFast(text) {
  const clean = cleanInput(text);
  return { text: clean, notice: null, ...labelRequest(clean, keywordItems(clean)) };
}

function addUncoveredKeywordItems(text, llmItems) {
  const active = activeText(text);
  const explicitType = detectProjectType(text);
  llmItems = llmItems.filter(item => {
    if (item.decision === 'type' && explicitType) return false;
    return active === text || active.includes(item.quote);
  });
  const aiDecisions = new Set(llmItems.filter(item => item.decision !== 'scope').map(item => item.decision));
  return [...keywordItems(text).filter((item) => !aiDecisions.has(item.decision)), ...llmItems];
}

// Successful AI answers for a text already checked in this tab, so a repeat is instant. Memory only; cleared on reload.
const CACHE_MAX = 20;
const cache = new Map();
let generation = 0;
export function clearAnalysisCache() {
  generation++;
  cache.clear();
}

export async function analyse(text, { fetchImpl = fetch, endpoint = '/api/extract', signal, timeoutMs = TIMEOUT_MS } = {}) {
  const clean = cleanInput(text);
  signal?.throwIfAborted();
  const epoch = generation;
  const key = JSON.stringify([endpoint, clean]);
  if (cache.has(key)) return structuredClone(cache.get(key));

  let serverDroppedCount = 0;
  let notice = FALLBACK_NOTICE;
  const ctrl = new AbortController();
  const cancel = () => ctrl.abort();
  signal?.addEventListener("abort", cancel, { once: true });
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
      const llmItems = readItems(payload?.items);
      serverDroppedCount = Number.isSafeInteger(payload?.droppedCount) && payload.droppedCount > 0 ? payload.droppedCount : 0;
      if (serverDroppedCount > 0 && llmItems.length === 0) throw new Error('No provider items passed validation');
      ctrl.signal.throwIfAborted();
      if (epoch !== generation) throw new DOMException('Analysis cleared', 'AbortError');
      const verified = labelRequest(clean, llmItems);
      if (llmItems.length && !verified.candidates.some(c => c.source === 'llm')) {
        return { ...analyseFast(clean), notice: FALLBACK_NOTICE, dropped: verified.dropped,
          droppedCount: serverDroppedCount + verified.droppedCount };
      }
      const rejected = verified.dropped.filter(d => d.source === 'llm');
      const accepted = llmItems.filter(item => !rejected.some(d =>
        d.decision === item.decision && d.quote === item.quote));
      const result = labelRequest(clean, addUncoveredKeywordItems(clean, accepted));
      const full = { text: clean, notice: null, ...result,
        dropped: [...result.dropped, ...rejected],
        droppedCount: result.droppedCount + serverDroppedCount + rejected.length };
      cache.set(key, structuredClone(full));
      if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
      return full;
    } else if (res.status === 429 || res.status === 413 || res.status === 400) {
      const msg = (await res.json().catch(() => ({}))).error;
      throw Object.assign(new Error(msg || 'The request was rejected.'), { fatal: true });
    } else {
      const message = { 503: 'The provider is unreachable.', 504: 'Refinement timed out.',
        502: 'The provider could not return a usable extraction.' }[res.status];
      if (message) notice = message + ' Showing rules only.';
    }
  } catch (e) {
    signal?.throwIfAborted();
    if (generation !== epoch) throw new DOMException('Analysis cleared', 'AbortError');
    if (e.fatal) throw e;
    notice = FALLBACK_NOTICE; // network error, timeout or unreadable reply: keep working without the AI
  } finally {
    signal?.removeEventListener("abort", cancel);
    clearTimeout(timer);
  }
  signal?.throwIfAborted();
  if (generation !== epoch) throw new DOMException('Analysis cleared', 'AbortError');
  const result = analyseFast(clean);
  return { ...result, notice, droppedCount: result.droppedCount + serverDroppedCount };
}
