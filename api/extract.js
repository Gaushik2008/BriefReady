// Vercel serverless function: the only place the LLM key lives. Never returns the key or raw errors.
import { buildMessages, parseModelJson, PROMPT_VERSION } from '../src/engine/extraction.js';

const NIM_URL = 'https://integrate.api.nvidia.com/v1/chat/completions';

// Optional JSON merged into the model request, e.g. {"chat_template_kwargs":{"enable_thinking":false}} to turn off
// reasoning on models that support it. Set in the environment so it needs no code change. Ignored if it is not valid JSON.
function extraBody(env) {
  try {
    const x = env.LLM_EXTRA_BODY ? JSON.parse(env.LLM_EXTRA_BODY) : {};
    return x && typeof x === 'object' && !Array.isArray(x) ? x : {};
  } catch {
    return {};
  }
}

export function createHandler({ fetchImpl = fetch, env = process.env, now = () => Date.now() } = {}) {
  const hits = new Map(); // ip -> request timestamps (best effort per instance)

  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');

    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return res.status(405).json({ error: 'Use POST.' });
    }
    if (req.headers?.['x-forwarded-proto'] === 'http') {
      return res.status(400).json({ error: 'HTTPS only.' });
    }

    const apiKey = env.NVIDIA_API_KEY;
    const model = env.LLM_MODEL;
    if (!apiKey || !model) return res.status(500).json({ error: 'Extraction is not configured.' });

    const limit = Number(env.RATE_LIMIT_PER_MIN) || 10;
    const ip = String(req.headers?.['x-forwarded-for'] ?? req.socket?.remoteAddress ?? 'unknown').split(',')[0].trim();
    const t = now();
    const recent = (hits.get(ip) ?? []).filter((x) => t - x < 60_000);
    if (recent.length >= limit) {
      hits.set(ip, recent);
      return res.status(429).json({ error: 'Too many requests. Try again in a minute.' });
    }
    recent.push(t);
    hits.set(ip, recent);

    let body = req.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch { body = null; }
    }
    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    if (!text) return res.status(400).json({ error: 'Paste a client request first.' });
    const max = Number(env.MAX_INPUT_CHARS) || 4000;
    if (text.length > max) return res.status(413).json({ error: `Request is too long (max ${max} characters).` });

    try {
      const upstream = await fetchImpl(NIM_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model, messages: buildMessages(text), temperature: 0, max_tokens: Number(env.LLM_MAX_TOKENS) || 2000, ...extraBody(env) }),
        signal: AbortSignal.timeout(Number(env.LLM_TIMEOUT_MS) || 20000), // fail cleanly before the platform kills the function
      });
      if (!upstream.ok) return res.status(502).json({ error: 'The extraction service failed. Try again.' });
      const data = await upstream.json();
      const items = parseModelJson(data?.choices?.[0]?.message?.content);
      return res.status(200).json({ items, model, promptVersion: PROMPT_VERSION });
    } catch {
      return res.status(502).json({ error: 'Could not read the extraction result. Try again.' });
    }
  };
}

export default createHandler();
