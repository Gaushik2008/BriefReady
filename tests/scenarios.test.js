// The master-prompt scenarios, run through the real pipeline: analyse (rules, fallback or mocked AI) -> type -> topics -> questions.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { analyse, analyseFast, clearAnalysisCache } from '../src/engine/analyse.js';

// The analysis cache is per tab; each test must start without answers cached by another test.
beforeEach(() => clearAnalysisCache());
import { detectProjectType, coverTopics, topicQuestions } from '../src/engine/projectTypes.js';
import { buildQuestions } from '../src/engine/questions.js';

const down = () => vi.fn(async () => ({ ok: false, status: 502, json: async () => ({}) }));
const ai = (items) => vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ items }) }));

async function run(text, items) {
  const r = await analyse(text, { fetchImpl: items ? ai(items) : down() });
  const type = detectProjectType(r.text);
  const topics = type ? coverTopics(r.text, type.id) : [];
  const questions = buildQuestions(r.rows, topicQuestions(topics));
  return { ...r, type, topics, questions };
}
const row = (r, id) => r.rows.find((x) => x.id === id);
const never = (r) => r.rows.filter((x) => x.status !== 'missing').every((x) => r.text.toLowerCase().includes(x.quote.toLowerCase()));

describe('Scenario 1: extremely vague request', () => {
  const text = 'Build a modern website for my business. Make it attractive and finish it quickly.';
  it('with the AI down: only the stated type confirmed, vague words flagged, everything else missing, High risk', async () => {
    const r = await run(text);
    expect(r.counts.confirmed).toBe(1);
    expect(row(r, 'type')).toMatchObject({ status: 'confirmed', quote: 'website' });
    expect(row(r, 'style')).toMatchObject({ status: 'unclear', quote: 'modern' });
    expect(row(r, 'deadline')).toMatchObject({ status: 'unclear', quote: 'quickly' });
    for (const id of ['scope', 'budget', 'content', 'audience']) expect(row(r, id).status).toBe('missing');
    expect(r.risk.band).toBe('High');
  });
  it('with the AI: at most the type is confirmed, and no requirement is fabricated', async () => {
    const r = await run(text, [{ decision: 'type', status: 'confirmed', quote: 'website', source: 'llm' }]);
    expect(r.counts.confirmed).toBe(1);
    expect(r.risk.score).toBeGreaterThanOrEqual(61);
    expect(never(r)).toBe(true);
  });
  it('asks about pages and features, design, content and deadline', async () => {
    const r = await run(text);
    const ids = r.questions.map((q) => q.id);
    expect(ids).toEqual(expect.arrayContaining(['deadline', 'scope', 'budget', 'content', 'style']));
    expect(r.questions.find((q) => q.id === 'scope').text).toMatch(/pages, screens or features.*first release/);
  });
});

describe('Scenario 2: detailed portfolio request', () => {
  const text = 'I need a five-page portfolio website with Home, About, Services, Projects and Contact pages. Use a dark theme. Add a contact form and WhatsApp button. Deliver it within three weeks. My budget is ₹15,000.';
  const items = [{ decision: 'type', status: 'confirmed', quote: 'portfolio website', source: 'llm' }];
  it('confirms type, theme, scope, timeline and budget; leaves content and audience open', async () => {
    const r = await run(text, items);
    for (const id of ['type', 'style', 'deadline', 'scope', 'budget']) expect(row(r, id).status).toBe('confirmed');
    expect(row(r, 'style').quote).toBe('dark theme');
    expect(row(r, 'deadline').quote).toBe('within three weeks');
    expect(row(r, 'budget').quote).toMatch(/15,000/);
    expect(row(r, 'content').status).toBe('missing');
    expect(row(r, 'audience').status).toBe('missing');
    expect(never(r)).toBe(true);
  });

  it('flags competing page counts while keeping independent listed pages additive', async () => {
    expect(row(await run('Build a website. Include 5 pages. We also need 10 pages.'), 'scope').status).toBe('unclear');
    expect(row(await run('Create a portfolio website with Home, About, Services, Projects and Contact pages.'), 'scope').status).toBe('confirmed');
  });

  it('marks explicitly undecided scope as unclear rather than absent', async () => {
    for (const text of ['We need a website but don’t know what pages yet.', 'Build a website. We still need to decide how many pages.', 'We want a dashboard but have not decided what it should track.', 'Build a company website, pages to be decided.', 'We need a dashboard someday, but the details are vague.']) {
      expect(row(await run(text), 'scope').status).toBe('unclear');
    }
    expect(row(await run('We need a mobile app but have not decided Android or iOS.'), 'scope').status).toBe('missing');
    expect(row(await run('Build an app for busy parents.'), 'audience').status).toBe('unclear');
  });

  it('keeps negation clause-local and handles emphatic not without wording', async () => {
    const result = await run('Do not build a dashboard. Build a portfolio website, not without a contact form.');
    expect(result.type.id).toBe('portfolio');
    expect(result.candidates.some(x => x.category === 'scope' && /contact form/i.test(x.quote))).toBe(true);
  });

  it('keeps features explicitly waiting for a later phase out of current scope', async () => {
    const result = await run('Build an AI assistant. User accounts can wait until phase two.');
    expect(row(result, 'scope').status).toBe('missing');
    expect(result.candidates.some(candidate => /phase two/i.test(candidate.quote))).toBe(true);
  });
  it('extracts the five pages, the theme and both contact options as grounded topics', async () => {
    const r = await run(text, items);
    expect(r.type.id).toBe('portfolio');
    const t = Object.fromEntries(r.topics.map((x) => [x.id, x]));
    expect(t.pages).toMatchObject({ status: 'confirmed', quote: 'Home, About, Services, Projects and Contact' });
    expect(t.theme).toMatchObject({ status: 'confirmed', quote: 'dark theme' });
    expect(t.contact.status).toBe('confirmed');
    expect(t.contact.quote).toMatch(/contact form/i);
    expect(t.contact.quote).toMatch(/WhatsApp button/i);
  });
  it('does not ask about anything already specified', async () => {
    const r = await run(text, items);
    const ids = r.questions.map((q) => q.id);
    for (const id of ['deadline', 'scope', 'budget', 'style', 'type', 'topic-pages', 'topic-theme', 'topic-contact']) expect(ids).not.toContain(id);
    expect(ids).toEqual(expect.arrayContaining(['content', 'audience']));
  });
  it('does not ask e-commerce questions of a portfolio', async () => {
    const r = await run(text, items);
    const all = r.questions.map((q) => q.text).join(' ').toLowerCase();
    for (const word of ['shipping', 'inventory', 'refund', 'payment gateway', 'cart']) expect(all).not.toContain(word);
  });
});

describe('Scenario 3: e-commerce request', () => {
  const text = 'Build an online store for clothing. Customers should browse products, add items to a cart and pay online.';
  it('detects an e-commerce project from the client\'s own words', async () => {
    const r = await run(text);
    expect(r.type).toMatchObject({ id: 'ecommerce', quote: 'online store' });
  });
  it('marks the cart as confirmed and payment as unclear, quoting the client', async () => {
    const r = await run(text);
    const t = Object.fromEntries(r.topics.map((x) => [x.id, x]));
    expect(t.cart).toMatchObject({ status: 'confirmed', quote: 'cart' });
    expect(t.payment).toMatchObject({ status: 'unclear', quote: 'pay online' });
  });
  it('asks about product management, payment, shipping, inventory and orders', async () => {
    const r = await run(text);
    const ids = r.questions.map((q) => q.id);
    for (const id of ['topic-products', 'topic-payment', 'topic-shipping', 'topic-inventory', 'topic-orders']) expect(ids).toContain(id);
    expect(ids).not.toContain('topic-cart');
    expect(r.questions.find((q) => q.id === 'topic-payment').text).toMatch(/^You mentioned "pay online"\./);
  });
  it('orders the project-specific P1 questions ahead of P2 ones', async () => {
    const r = await run(text);
    const pos = (id) => r.questions.findIndex((q) => q.id === id);
    expect(pos('topic-payment')).toBeLessThan(pos('topic-inventory'));
    expect(pos('topic-shipping')).toBeLessThan(pos('topic-orders'));
  });
  it('every question explains why it matters', async () => {
    const r = await run(text);
    for (const q of r.questions.filter((x) => x.id !== 'type')) expect(q.why).toBeTruthy();
  });
});

describe('no-AI fallback keeps the type consistent with the detected project type', () => {
  it('confirms Type from "online store" and from a plain "website"', async () => {
    const store = await run('Build an online store for clothing. Customers should browse products, add items to a cart and pay online.');
    expect(row(store, 'type')).toMatchObject({ status: 'confirmed', quote: 'online store' });
    const site = await run('Build a modern website for my business. Make it attractive and finish it quickly.');
    expect(row(site, 'type')).toMatchObject({ status: 'confirmed', quote: 'website' });
  });

  it('recognizes explicit AI projects offline and keeps a website with a chatbot a website', () => {
    expect(analyseFast('Build an AI chatbot for customer support.').statuses.type).toBe('confirmed');
    expect(analyseFast('Build an AI chatbot for customer support.').rows.find((r) => r.id === 'type').quote).toBe('AI');
    expect(analyseFast('Build a website with an AI chatbot.').rows.find((r) => r.id === 'type').quote).toBe('website');
  });

  it('keeps the named primary type when feature words name another category', () => {
    const text = 'Build a mobile app with login, sign-up and a shopping cart. Include a search bar.';
    expect(detectProjectType(text).id).toBe('mobile');
    expect(analyseFast(text).statuses).toMatchObject({ type: 'confirmed', scope: 'confirmed' });
    expect(detectProjectType("We don't need an online store, just a simple website.").id).toBe('website');
    expect(detectProjectType('Build a backend API for inventory.').id).toBe('backend');
  });

  it('keeps explicit project types confirmed when platform details remain open', () => {
    const result = analyseFast('We need a mobile app but have not decided Android or iOS.');
    expect(result.rows.find((r) => r.id === 'type')).toMatchObject({ status: 'confirmed', quote: 'mobile app' });
  });

  it('keeps additive scope confirmed and marks explicit vague timing as unclear', () => {
    const scope = analyseFast('Build a website with online payments, an admin dashboard and a gift card feature.');
    expect(scope.statuses.scope).toBe('confirmed');
    for (const text of ['Need it before the festival.', 'Finish in a few weeks.', 'Deliver it as early as you can.', 'We need it next month.']) {
      expect(analyseFast(text).statuses.deadline).toBe('unclear');
    }
  });

  it('captures concrete game styles and contradictory content provision', () => {
    expect(analyseFast('Develop a pixel-art horror game.').statuses.style).toBe('confirmed');
    expect(analyseFast('We will provide the logo, but also need you to design a new logo.').statuses.content).toBe('unclear');
  });
});
