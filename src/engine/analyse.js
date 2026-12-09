// Client-side pipeline: call /api/extract, then label with rules + validator.
// If the AI step fails, the deterministic rules still run and the user is told.
import { labelRequest } from './labeller.js';

export const MAX_INPUT_CHARS = 4000;

export async function analyse(text, { fetchImpl = fetch, endpoint = '/api/extract' } = {}) {
  const clean = String(text ?? '').trim();
  if (!clean) throw new Error('Paste a client request first.');
  if (clean.length > MAX_INPUT_CHARS) throw new Error(`Request is too long (max ${MAX_INPUT_CHARS} characters).`);

  let llmItems = [];
  let notice = null;
  try {
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: clean }),
    });
    if (res.ok) {
      llmItems = (await res.json()).items ?? [];
    } else if (res.status === 429 || res.status === 413 || res.status === 400) {
      const msg = (await res.json().catch(() => ({}))).error;
      throw Object.assign(new Error(msg || 'The request was rejected.'), { fatal: true });
    } else {
      notice = 'AI extraction is unavailable right now. Showing the exact numbers and dates found by rules only.';
    }
  } catch (e) {
    if (e.fatal) throw e;
    notice = 'AI extraction is unavailable right now. Showing the exact numbers and dates found by rules only.';
  }
  return { text: clean, notice, ...labelRequest(clean, llmItems) };
}
