// Client-side pipeline: call /api/extract, then label with rules + validator.
// If the AI step fails, the deterministic rules still run and the user is told.
import { labelRequest } from './labeller.js';
import { vagueItems } from './vague.js';
import { detectProjectType } from './projectTypes.js';
import { MAX_INPUT_CHARS, readItems } from './extraction.js';

export { MAX_INPUT_CHARS };
export const TIMEOUT_MS = 25000;
const FALLBACK_NOTICE =
  'AI extraction is unavailable right now. Showing the exact numbers and dates found by rules only, plus vague words flagged by keyword checks.';

export async function analyse(text, { fetchImpl = fetch, endpoint = '/api/extract', timeoutMs = TIMEOUT_MS } = {}) {
  const clean = String(text ?? '').trim();
  if (!clean) throw new Error('Paste a client request first.');
  if (clean.length > MAX_INPUT_CHARS) throw new Error(`Request is too long (max ${MAX_INPUT_CHARS} characters).`);

  let llmItems = [];
  let notice = null;
  let serverDrops = 0;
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
      if (Number.isInteger(payload.droppedCount) && payload.droppedCount >= 0 && payload.droppedCount <= 20) {
        serverDrops = payload.droppedCount;
      }
    } else if (res.status === 429 || res.status === 413 || res.status === 400) {
      const body = await res.json().catch(() => null);
      const msg = typeof body?.error === 'string' ? body.error.slice(0, 200) : null;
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
  if (notice) {
    llmItems = vagueItems(clean);
    // A specific phrase such as "online store" or "portfolio" confirms the type; generic "website" and "AI" are left to the AI.
    const t = detectProjectType(clean);
    if (t && t.id !== 'ai' && t.id !== 'website') llmItems.push({ decision: 'type', status: 'confirmed', quote: t.quote, source: 'keywords' });
  }
  const labelled = labelRequest(clean, llmItems);
  return { text: clean, notice, ...labelled, droppedCount: labelled.droppedCount + serverDrops };
}
