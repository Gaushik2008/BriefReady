// Vercel serverless function: the only place the LLM key lives. Never returns the key or raw errors.
import { buildMessages, parseModelJson, PROMPT_VERSION, MAX_INPUT_CHARS } from '../src/engine/extraction.js';
import { validateItems } from '../src/engine/validator.js';

const NIM_URL = 'https://integrate.api.nvidia.com/v1/chat/completions';
const MAX_BODY_BYTES = MAX_INPUT_CHARS * 6 + 1024;
const MAX_PROVIDER_BYTES = 128 * 1024;
const WINDOW_MS = 60_000;
const MAX_CLIENTS = 2048;
const NEMOTRON_MODELS = new Set(['nvidia/nemotron-3.5-lightning-30b-a3b', 'nvidia/nemotron-3-ultra-550b-a55b']);

function extraBody(env, model) {
  try {
    const value = JSON.parse(env.LLM_EXTRA_BODY || '{}');
    const options = value?.chat_template_kwargs;
    const supported = options && typeof options === 'object' && !Array.isArray(options) ? options : {};
    const directAnswer = NEMOTRON_MODELS.has(model) ? { enable_thinking: false } : {};
    return Object.keys(directAnswer).length || Object.keys(supported).length
      ? { chat_template_kwargs: { ...directAnswer, ...supported } }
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

const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);

function retryDelay(response, attempt, random) {
  const raw = response?.headers?.get?.('retry-after');
  if (raw) {
    const seconds = Number(raw);
    const date = Date.parse(raw);
    const ms = Number.isFinite(seconds) ? seconds * 1000 : Number.isFinite(date) ? Math.max(0, date - Date.now()) : NaN;
    if (Number.isFinite(ms)) return Math.max(0, ms);
  }
  return 100 * (2 ** (attempt - 1)) + Math.floor(random() * 100);
}

export function createHandler({ fetchImpl = fetch, env = process.env, now = () => Date.now(), clock = () => performance.now(), sleepImpl = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), random = Math.random, logEvent = (event) => console.info(JSON.stringify(event)) } = {}) {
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
    if (!apiKey || !model) {
      const requestId = globalThis.crypto?.randomUUID?.() ?? `req-${Math.floor(random() * 1e12).toString(36)}`;
      try { logEvent({ event: 'nim_extraction', requestId, outcome: 'not_configured', missingKey: !apiKey, missingModel: !model }); } catch { /* diagnostics must not affect the response */ }
      return res.status(500).json({ error: 'Extraction is not configured.', code: 'not_configured', requestId });
    }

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
    const started = clock();
    const requestId = globalThis.crypto?.randomUUID?.() ?? `req-${Math.floor(random() * 1e12).toString(36)}`;
    let attempts = 0;
    const emit = (outcome, upstreamStatus = null) => {
      try { logEvent({ event: 'nim_extraction', requestId, model, outcome, attempts, upstreamStatus, elapsedMs: Math.max(0, Math.round(clock() - started)) }); } catch { /* diagnostics must not affect the response */ }
    };
    const signal = AbortSignal.timeout(timeout);
    let upstreamStatus = null;
    try {
      let upstream;
      let data;
      const body = {
        model,
        messages: buildMessages(text),
        ...extraBody(env, model),
        temperature: 0,
        max_tokens: positiveInt(env.LLM_MAX_TOKENS, 2000, 4000),
      };
      for (let attempt = 1; attempt <= 2; attempt++) {
        attempts = attempt;
        upstreamStatus = null;
        try {
          upstream = await fetchImpl(NIM_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify(body),
            signal,
            redirect: 'error',
          });
        } catch (error) {
          if (signal.aborted || error?.name === 'TimeoutError' || !(error instanceof TypeError) || attempt === 2) throw error;
          const wait = retryDelay(null, attempt, random);
          if (timeout - (clock() - started) <= wait + 500) throw error;
          await sleepImpl(wait);
          continue;
        }
        upstreamStatus = upstream.status;
        if (upstream.ok) {
          data = await readProvider(upstream);
          if (data?.choices?.[0]?.finish_reason !== 'length' || body.max_tokens === 4000 || attempt === 2) break;
          const wait = retryDelay(null, attempt, random);
          if (timeout - (clock() - started) <= wait + 500) break;
          body.max_tokens = 4000;
          await sleepImpl(wait);
          if (timeout - (clock() - started) <= 500) break;
          continue;
        }
        if (upstream.ok || !RETRYABLE_STATUS.has(upstream.status) || attempt === 2) break;
        const wait = retryDelay(upstream, attempt, random);
        if (timeout - (clock() - started) <= wait + 500) break;
        await upstream.body?.cancel().catch(() => {});
        await sleepImpl(wait);
      }
      if (!upstream?.ok) {
        const retryable = RETRYABLE_STATUS.has(upstream?.status);
        emit(retryable ? 'provider_unavailable' : 'provider_rejected', upstreamStatus);
        return res.status(retryable ? 503 : 502).json({ error: 'The extraction service is unavailable. Your local analysis is still available.', code: retryable ? 'provider_unavailable' : 'provider_rejected', requestId });
      }
      if (data?.choices?.[0]?.finish_reason === 'length') {
        emit('truncated', upstreamStatus);
        return res.status(502).json({ code: 'truncated', error: 'Incomplete extraction. Local analysis remains available.', requestId });
      }
      const { kept, droppedCount } = validateItems(parseModelJson(data?.choices?.[0]?.message?.content), text);
      const items = kept.map(({ decision, status, quote, source }) => ({ decision, status, quote, source }));
      if (droppedCount > 0 && items.length === 0) {
        emit('invalid_extraction', upstreamStatus);
        return res.status(502).json({ error: 'The extraction could not be validated. Your local analysis is still available.', code: 'invalid_extraction', requestId });
      }
      emit(droppedCount ? 'success_with_rejected_items' : 'success', upstreamStatus);
      return res.status(200).json({ items, droppedCount, promptVersion: PROMPT_VERSION, requestId });
    } catch (error) {
      if (signal.aborted || error?.name === 'TimeoutError') {
        emit('timeout', upstreamStatus);
        return res.status(504).json({ error: 'The extraction service took too long. Your local analysis is still available.', code: 'provider_timeout', requestId });
      }
      if (error instanceof TypeError && upstreamStatus === null) {
        emit('network_failure');
        return res.status(503).json({ code: 'network_failure', error: 'Provider unreachable. Local analysis remains available.', requestId });
      }
      emit('invalid_response', upstreamStatus);
      return res.status(502).json({ error: 'The extraction response could not be validated. Your local analysis is still available.', code: 'invalid_response', requestId });
    }
  };
}

export default createHandler();
