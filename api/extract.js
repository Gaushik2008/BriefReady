// Vercel serverless function: the only place the LLM key lives. Never returns the key or raw errors.
import { buildMessages, parseModelJson, PROMPT_VERSION, MAX_INPUT_CHARS } from '../src/engine/extraction.js';
import { validateItems } from '../src/engine/validator.js';

const NIM_URL = 'https://integrate.api.nvidia.com/v1/chat/completions';
const MAX_BODY_BYTES = MAX_INPUT_CHARS * 6 + 1024;
const MAX_PROVIDER_BYTES = 128 * 1024;
const WINDOW_MS = 60_000;
const MAX_CLIENTS = 2048;

function extraBody(env) {
  try {
    const value = JSON.parse(env.LLM_EXTRA_BODY || '{}');
    const options = value?.chat_template_kwargs;
    return options && typeof options === 'object' && !Array.isArray(options)
      ? { chat_template_kwargs: options }
      : {};
  } catch {
    return {};
  }
}

function positiveInt(value, fallback, ceiling) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? Math.min(number, ceiling) : fallback;
}

async function readProvider(response) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of response.body) {
    bytes += chunk.byteLength;
    if (bytes > MAX_PROVIDER_BYTES) throw new Error('Provider response is too large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks, bytes).toString('utf8'));
}

export function createHandler({ fetchImpl = fetch, env = process.env, now = () => Date.now() } = {}) {
  const hits = new Map();
  let nextSweep = 0;

  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');

    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return res.status(405).json({ error: 'Use POST.' });
    }
    if (req.headers?.['x-forwarded-proto'] === 'http') {
      return res.status(400).json({ error: 'HTTPS only.' });
    }

    const media = req.headers?.['content-type']?.split(';')[0].trim().toLowerCase();
    if (media !== 'application/json') return res.status(415).json({ error: 'Send an application/json request.' });
    let body = req.body;
    if (Number(req.headers?.['content-length']) > MAX_BODY_BYTES ||
        (typeof body === 'string' && Buffer.byteLength(body) > MAX_BODY_BYTES)) {
      return res.status(413).json({ error: 'Request body is too large.' });
    }
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch { body = null; }
    }
    if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length !== 1 || typeof body.text !== 'string') {
      return res.status(400).json({ error: 'Send a JSON object with client request text.' });
    }
    const text = body.text.trim();
    if (!text) return res.status(400).json({ error: 'Paste a client request first.' });
    const max = positiveInt(env.MAX_INPUT_CHARS, MAX_INPUT_CHARS, MAX_INPUT_CHARS);
    if (body.text.length > max) return res.status(413).json({ error: 'Request is too long (max ' + max + ' characters).' });

    const apiKey = env.NVIDIA_API_KEY;
    const model = env.LLM_MODEL;
    if (!apiKey || !model) return res.status(500).json({ error: 'Extraction is not configured.' });

    const limit = positiveInt(env.RATE_LIMIT_PER_MIN, 10, 120);
    const forwarded = env.VERCEL === '1' ? req.headers?.['x-vercel-forwarded-for'] ?? req.headers?.['x-forwarded-for'] : null;
    const ip = String(forwarded ?? req.socket?.remoteAddress ?? 'unknown').split(',')[0].trim();
    const t = now();
    if (t >= nextSweep) {
      for (const [client, window] of hits) if (window.end <= t) hits.delete(client);
      nextSweep = t + WINDOW_MS;
    }
    const previous = hits.get(ip);
    const window = previous?.end > t ? previous : { count: 0, end: t + WINDOW_MS };
    const limited = window.count >= limit;
    if (limited || (!previous && hits.size >= MAX_CLIENTS)) {
      res.setHeader('Retry-After', String(Math.ceil(((limited ? window.end : nextSweep) - t) / 1000)));
      return res.status(429).json({ error: 'Too many requests. Try again in a minute.' });
    }
    window.count++;
    hits.set(ip, window);

    const timeout = positiveInt(env.LLM_TIMEOUT_MS, 20_000, 25_000);
    const signal = AbortSignal.timeout(timeout);
    try {
      const upstream = await fetchImpl(NIM_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model,
          messages: buildMessages(text),
          ...extraBody(env),
          temperature: 0,
          max_tokens: positiveInt(env.LLM_MAX_TOKENS, 2000, 4000),
        }),
        signal,
        redirect: 'error',
      });
      if (!upstream.ok) return res.status(502).json({ error: 'The extraction service failed. Try again.' });
      const data = await readProvider(upstream);
      const { kept, droppedCount } = validateItems(parseModelJson(data?.choices?.[0]?.message?.content), text);
      const items = kept.map(({ decision, status, quote, source }) => ({ decision, status, quote, source }));
      return res.status(200).json({ items, droppedCount, promptVersion: PROMPT_VERSION });
    } catch (error) {
      if (signal.aborted || error?.name === 'TimeoutError') {
        return res.status(504).json({ error: 'The extraction service took too long.' });
      }
      return res.status(502).json({ error: 'Could not read the extraction result. Try again.' });
    }
  };
}

export default createHandler();
