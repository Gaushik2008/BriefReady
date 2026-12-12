import { describe, it, expect } from 'vitest';
import { validateQuote } from '../src/engine/validator.js';

// Realistic client requests (short, messy, mixed channels).
const REQUESTS = [
  'Hi, we need an online store for our bakery, launch by 15 March, budget ₹50,000.',
  'Redesign our landing page to the attached brand guide: 3 sections, 5 working days, ₹20,000.',
  'pls make my site look better and faster',
  'Need a portfolio site for my photography. Around 6 pages, contact form, dark theme. ASAP!!',
  'We run a gym in Chennai. Want a booking system and online payments by end of January. Budget flexible.',
  'Build a modern website quickly.',
  'Can you add a blog and a newsletter signup to our existing WordPress site? Budget ₹12,000.',
  'Live by 20 Jan, budget around ₹60,000, need a contact form and payments.',
];

// Genuine quotes: exact substrings, then perturbed the way real pasting perturbs them.
const GENUINE = [];
for (const text of REQUESTS) {
  const words = text.split(/\s+/);
  for (let n = 1; n <= 4; n++) {
    for (let i = 0; i + n <= words.length; i += 2) {
      const raw = words.slice(i, i + n).join(' ').replace(/^[^\p{L}\p{N}₹]+|[^\p{L}\p{N}]+$/gu, '');
      if (raw.length < 2) continue;
      GENUINE.push({ text, quote: raw });
      GENUINE.push({ text, quote: raw.toUpperCase() });
      GENUINE.push({ text, quote: `  ${raw.replace(/ /g, '   ')}  ` });
    }
  }
}

// Invented: plausible requirements and near-miss numbers/dates that are NOT in the request.
const INVENTED = [
  ...REQUESTS.flatMap((text) => [
    { text, quote: 'needs a booking system' },
    { text, quote: 'multilingual support' },
    { text, quote: 'integrate with SAP' },
    { text, quote: 'budget ₹99,999' },
    { text, quote: 'launch by 1 December' },
    { text, quote: '25 pages' },
    { text, quote: 'ecommerce' },
  ]),
  // One-digit and one-letter near misses: must never be accepted as the client's words.
  { text: 'Budget is ₹100000000.', quote: '₹100000001' },
  { text: 'Budget is ₹50,000.', quote: '₹50,001' },
  { text: 'Live by 20 Jan.', quote: 'by 26 Jan' },
  { text: 'We need 5 pages.', quote: '15 pages' },
  { text: 'We need 3 sections.', quote: '8 sections' },
  { text: 'Deadline: 5 working days.', quote: '6 working days' },
];

describe('validator under stress (README section 17: invented items stay at zero)', () => {
  it('keeps every genuine quote, including case and spacing changes (no false drops)', () => {
    const falseDrops = GENUINE.filter((c) => !validateQuote(c.quote, c.text).valid);
    expect(falseDrops.map((c) => c.quote)).toEqual([]);
    expect(GENUINE.length).toBeGreaterThan(200);
  });

  it('accepts no invented or near-miss quote', () => {
    const leaked = INVENTED.filter((c) => validateQuote(c.quote, c.text).valid);
    expect(leaked.map((c) => c.quote)).toEqual([]);
  });

  it('rejects a letter change while accepting case normalisation', () => {
    expect(validateQuote('modern websit', 'Build a modern website quickly.').valid).toBe(false);
    expect(validateQuote('MODERN WEBSITE', 'Build a modern website quickly.').quote).toBe('modern website');
  });
});
