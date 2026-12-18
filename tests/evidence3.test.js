import { expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Review from '../src/Review.jsx';
import { analyseFast, analyse, clearAnalysisCache } from '../src/engine/analyse.js';
import { labelRequest } from '../src/engine/labeller.js';
import { createLoop, applyReply, currentRows } from '../src/engine/replyLoop.js';
import { createHandler } from '../api/extract.js';

const propose = (decision, quote) => ({ decision, quote, source: 'llm', status: 'confirmed' });

it.each([
  ['Add a reporting dashboard.', 'type', 'dashboard'],
  ['Our shop retails shoes for €75.', 'budget', '€75'],
  ['Our old site previously cost us $650 last year.', 'budget', '$650'],
  ['Agents must respond within 3 hours.', 'deadline', '3 hours'],
  ['The warranty lasts 6 months.', 'deadline', '6 months'],
])('rejects unrelated evidence in %s', (text, id, quote) => {
  expect(analyseFast(text).statuses[id]).toBe('missing');
  expect(labelRequest(text, [propose(id, quote)]).statuses[id]).toBe('missing');
});

it.each([
  ['We cannot afford £800.', 'budget'],
  ['If funded, budget €600.', 'budget'],
  ['Launch by 2027-02-29.', 'deadline'],
  ['Deliver on 31 April.', 'deadline'],
  ['Phase two includes 8 screens.', 'scope'],
  ['Budget $400–700.', 'budget'],
])('preserves qualified wording in %s', (text, id) => {
  expect(analyseFast(text).rows.find(r => r.id === id)).toMatchObject({ status: 'unclear', quote: text.slice(0,-1) });
});

it('retains existing product context without promoting a feature', () => {
  const text = 'Integrate AI into our platform';
  expect(labelRequest(text, [propose('type', text)]).statuses.type).toBe('unclear');
});

it('keeps dates distinct from intervals and isolates service terms', () => {
  const result = analyseFast('Launch by 2028-02-29. Provide replies within two hours.');
  expect(result.statuses.deadline).toBe('confirmed');
  expect(result.candidates[0].numbers).toEqual(['2028','02','29']);
});

it('keeps conflicting values, rejects paraphrases and altered amounts', () => {
  const result = labelRequest('Budget GBP 500 or GBP 700', [propose('budget','GBP 900'), propose('budget','five hundred pounds')]);
  expect(result.droppedCount).toBe(2);
  expect(result.rows.find(r => r.id === 'budget').evidence).toMatchObject({
    strength: 'Conflicting evidence', conflicts: ['Budget GBP 500','GBP 700'],
  });
});

it('shows highlighted reply evidence and the requirement revision', () => {
  const result = analyseFast('Build a portfolio');
  const reply = analyseFast('Budget €880');
  const loop = applyReply(createLoop(result.rows, result.text), reply.text, reply.rows);
  const html = renderToStaticMarkup(createElement(Review, { loop, rows: currentRows(loop), result }));
  expect(html).toContain('Client reply 1 · Requirement v2');
  expect(html).toContain('<mark>Budget €880</mark>');
});

it('does not allow a rejected proposal to suppress local evidence', async () => {
  const fetchImpl = async () => Response.json({ items: [propose('style','invented'), propose('type','website')] });
  const r = await analyse('Modern website please', { fetchImpl });
  expect(r.statuses.style).toBe('unclear');
  expect(r.droppedCount).toBe(1);
});

it('discards late success after cache reset even if transport ignores cancellation', async () => {
  const pending = analyse('Budget €888', { fetchImpl: async () => Response.json({ items: [] }) });
  clearAnalysisCache();
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
});

it.each(['truncated','network_failure'])('classifies %s with bounded attempts', async code => {
  const fetchImpl = vi.fn(async () => {
    if (code === 'network_failure') throw new TypeError('offline');
    return Response.json({ choices: [{ finish_reason: 'length', message: { content: '{"items":[]}' } }] });
  });
  const handler = createHandler({ fetchImpl, env: { NVIDIA_API_KEY: 'mock', LLM_MODEL: 'mock' }, sleepImpl: async () => {}, logEvent: vi.fn() });
  const body = await handler({ method: 'POST', headers: { 'content-type': 'application/json' }, body: { text: 'Build a site' } },
    { setHeader() {}, status() { return this; }, json: x => x });
  expect(body.code).toBe(code);
  expect(fetchImpl).toHaveBeenCalledTimes(2);
});

it('retries one truncated completion with a larger output budget and logs the model, not input', async () => {
  const requests = [];
  const events = [];
  const fetchImpl = vi.fn(async (_url, options) => {
    requests.push(JSON.parse(options.body));
    return requests.length === 1
      ? Response.json({ choices: [{ finish_reason: 'length', message: { content: '{"items":' } }] })
      : Response.json({ choices: [{ finish_reason: 'stop', message: { content: '{"items":[]}' } }] });
  });
  const handler = createHandler({ fetchImpl, env: { NVIDIA_API_KEY: 'mock', LLM_MODEL: 'mock-model' }, sleepImpl: async () => {}, logEvent: e => events.push(e) });
  const body = await handler({ method: 'POST', headers: { 'content-type': 'application/json' }, body: { text: 'Confidential request' } },
    { setHeader() {}, status() { return this; }, json: x => x });
  expect(body.items).toEqual([]);
  expect(requests.map(({ max_tokens }) => max_tokens)).toEqual([2000, 4000]);
  expect(events.at(-1)).toMatchObject({ outcome: 'success', attempts: 2, model: 'mock-model' });
  expect(JSON.stringify(events)).not.toContain('Confidential request');
});

it('skips truncated-response recovery when too little request time remains', async () => {
  let elapsed = 0;
  const fetchImpl = vi.fn(async () => Response.json({ choices: [{ finish_reason: 'length', message: { content: '{"items":' } }] }));
  const handler = createHandler({ fetchImpl, env: { NVIDIA_API_KEY: 'mock', LLM_MODEL: 'mock', LLM_TIMEOUT_MS: '1000' },
    clock: () => elapsed, random: () => 0, sleepImpl: async () => { elapsed = 500; }, logEvent: vi.fn() });
  const body = await handler({ method: 'POST', headers: { 'content-type': 'application/json' }, body: { text: 'Build a site' } },
    { setHeader() {}, status() { return this; }, json: x => x });
  expect(body.code).toBe('truncated');
  expect(fetchImpl).toHaveBeenCalledTimes(1);
});

it.each(['SaaS application', 'e-commerce platform'])('keeps the complete product phrase %s', phrase => {
  expect(analyseFast('We want a ' + phrase).rows[0].quote).toBe(phrase);
});

it('distinguishes a bounded interval from competing figures', () => {
  expect(analyseFast('Budget £200–£450').rows.find(r => r.id === 'budget').evidence.conflicts).toEqual([]);
  expect(analyseFast('Budget £200 or £450').rows.find(r => r.id === 'budget').evidence.conflicts).toHaveLength(2);
});
