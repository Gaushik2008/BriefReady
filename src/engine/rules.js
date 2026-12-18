// Phase 1, step 2: deterministic rules (README section 8, stage 1).
// Catches explicit amounts, dates, durations and page counts. Same answer every time.
// Every item carries an exact substring of the pasted text as its quote.

const MONTH =
  '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const ORD = '(?:st|nd|rd|th)?';
const NUMWORD = '(?:one|two|three|four|five|six|seven|eight|nine|ten)';

const DATE_LEAD = '(?:(?:launch|live|go\\s+live|ready|done|due|delivered?)\\s+)?(?:(?:by|before|on|until|till)\\s+)?';
const DATE_CORE =
  `(?:\\d{1,2}${ORD}\\s+(?:of\\s+)?${MONTH}\\b|\\b${MONTH}\\s+\\d{1,2}${ORD}\\b|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}[./]\\d{1,2}[./]\\d{2,4})(?:,?\\s+\\d{4})?`;
const RELATIVE_DAY = /\b(?:today|tomorrow|tonight|noon|by noon|this weekend|next week|(?:this|next)\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|end of (?:this )?week|end of (?:this )?month|before lunch|(?:by|before|on|due|ready|launch(?: by)?|deliver(?:ed)? by)\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday))\b/giu;

const AMOUNT_SUFFIX = '(?:\\s?(?:k|thousands?|million|lakhs?|lacs?|crores?|m)\\b)?';
const MONEY_PRE = `(?:\u20B9|rs\\.?|inr|usd|eur|gbp|\\$|\u20AC|\u00A3)\\s?\\d+(?:,\\d+)*(?:\\.\\d+)?${AMOUNT_SUFFIX}`;
const MONEY_POST = '\\d+(?:,\\d+)*(?:\\.\\d+)?\\s?(?:k|thousands?|million|lakhs?|lacs?|crores?|m)?\\s*(?:/-\\s*)?(?:rupees|ruppees|rupes|rs|inr|usd|eur|gbp|dollars|euros|pounds?(?:\\s+sterling)?)\\b';
const MONEY_SUFFIX = '\\d+(?:,\\d+)*(?:\\.\\d+)?\\s?(?:k|thousands?|million|lakhs?|lacs?|crores?|m)\\b';
const BUDGET_LEAD = '(?:budget\\s*(?:of|is|around|about|approx\\.?|:)?\\s*)?';

const RULES = [
  { decision: 'style', re: /\b(?:dark|light)\s+(?:theme|mode)\b/giu },
  { decision: 'budget', re: new RegExp(`${BUDGET_LEAD}(?:${MONEY_PRE}|${MONEY_POST}|${MONEY_SUFFIX})`, 'giu') },
  { decision: 'deadline', re: new RegExp(`${DATE_LEAD}${DATE_CORE}`, 'giu') },
  { decision: 'deadline', re: RELATIVE_DAY },
  {
    decision: 'deadline',
    re: new RegExp(`(?:\\b(?:in|within)\\s+)?\\b(?:\\d+|${NUMWORD})\\s+(?:working\\s+|business\\s+)?(?:days?|weeks?|months?|hours?)\\b`, 'giu'),
  },
  {
    decision: 'scope',
    re: new RegExp(`\\b(?:\\d+|${NUMWORD})(?:\\s|-)(?:static\\s+|landing\\s+|product\\s+)?(?:pages?|sections?|screens?)\\b`, 'giu'),
  },
];

export function extractRules(text) {
  const found = [];
  for (const { decision, re } of RULES) {
    for (const m of text.matchAll(re)) {
      const quote = m[0].trim();
      if (!quote) continue;
      if (decision === 'budget' && /\b(?:thousands?|million)\b/i.test(quote)
        && !/[₹$£€]|\b(?:budget|usd|inr|gbp|eur|rs|rupees|pounds|dollars|euros)\b/i.test(quote)
        && !/\bbudget\b/i.test(text.slice(Math.max(0,m.index-24),m.index+quote.length+16))) continue;
      const ambiguousDate = decision === 'deadline' && /\d\/\d/.test(quote);
      const duration = decision === 'deadline' && /(?:days?|weeks?|months?|hours?)$/i.test(quote);
      const before = text.slice(0, m.index);
      if (duration && /\b(?:for|past|last)\s*$/i.test(before)) continue;
      found.push({ decision, status: ambiguousDate ? 'unclear' : 'confirmed', quote, source: 'rules', index: m.index });
    }
  }
  // Currency-free numbers need explicit financial context. Avoid traffic and duration counts.
  for (const m of text.matchAll(/\bbudget\s*(?:(?:is|of)\s+|:\s*)?\d[\d,]*(?:\.\d+)?\b(?!\s*(?:days?|weeks?|months?|users?|visitors?|pages?|%))|\b\d[\d,]*(?:\.\d+)?\s+budget\b/gi)) {
    const quote = m[0].replace(/,$/, '');
    if (!found.some(x => x.index < m.index + quote.length && x.index + x.quote.length > m.index))
      found.push({decision:'budget',status:'unclear',quote,index:m.index});
  }
  // Drop a match fully inside another match of a different rule (e.g. a day count inside a date phrase).
  const kept = found.filter(
    (a) => !found.some((b) => b !== a && b.index <= a.index && b.index + b.quote.length >= a.index + a.quote.length && (b.quote.length > a.quote.length || (b.quote.length === a.quote.length && b.index < a.index))),
  );
  return kept.sort((a, b) => a.index - b.index);
}
