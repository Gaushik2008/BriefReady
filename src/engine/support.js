// Semantic evidence check: an exact quote is not enough, it must also SUPPORT the decision it is attached to.
// "website" cannot be evidence for a Budget; "within three weeks" cannot be evidence for Scope.
// Applied to AI-proposed items only (rule items are built from the matching pattern, so they always fit).
// Budget and Deadline are strict (the quote must look like money / like time). Other decisions are rejected only when the
// quote is clearly a price or a time and has nothing that fits the decision. Neutral quotes pass: the validator has
// already proved they are the client's own words, and BriefReady never rewrites them.
const NUMW = '(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|a couple of|few)';

const MONEY_ANY = /(?:₹|\$|€|£|\brs\.?(?=\s|\d)|\binr\b|\busd\b|\brupees?\b|\bdollars?\b|\bbudget\b|\blakhs?\b|\blacs?\b|\bcrores?\b|\b\d+\s?k\b|\baffordable\b|\bcheap\w*\b|\blow[- ]cost\b|\bprice\b|\bpricing\b|\bcost\w*\b|\bfee\b|\bflexible\b|\bpay(?:ment)?\b)/i;
const MONEY_STRONG = /(?:(?:₹|\$|€|£|\brs\.?|\binr\b|\busd\b)\s?\d|\d[\d,]*\s?(?:rupees|dollars|lakhs?|crores?|k\b))/i;
const TIME_ANY = new RegExp(
  `(?:\\b(?:jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\b|\\b${NUMW}\\s+(?:working\\s+|business\\s+)?(?:days?|weeks?|months?|hours?)\\b|\\b(?:asap|soon|quick(?:ly)?|urgent(?:ly)?|fast(?:er)?|immediately|deadline|tomorrow|today|tonight|next\\s+(?:week|month)|end of|by|before|within|until|launch|go live|live|ready|deliver\\w*|due|date|timeline|turnaround)\\b|\\b\\d{1,2}[/-]\\d{1,2}\\b)`,
  'i',
);
const TIME_STRONG = new RegExp(`(?:\\b${NUMW}\\s+(?:working\\s+|business\\s+)?(?:days?|weeks?|months?)\\b|\\b(?:asap|quickly|deadline)\\b|\\bby\\s+\\d{1,2}\\b)`, 'i');

const OWN = {
  type: /\b(web ?site|app|store|shop|e-?commerce|landing|portfolio|dashboard|platform|saas|api|blog|pages?|site|portal|system|tool|software|chat ?bot|bot|ai)\b/i,
  style: /\b(modern|dark|light|minimal\w*|clean|theme|colou?rs?|design|look\w*|style|stylish|feel|fonts?|logo|brand\w*|professional|attractive|beautiful|sleek|premium|elegant|simple|bold|fresh|playful|better|nice)\b/i,
  scope: /\b(pages?|sections?|screens?|features?|functionality|logins?|forms?|cart|payments?|blog|gallery|search|dashboard|integrat\w+|ai|admin|booking|chat\w*|store|shop|app|sites?|web ?site|portal|add|build|include|redesign|faster|speed)\b/i,
  content: /\b(content|copy|text|photos?|images?|logos?|assets?|brand\w*|guide|videos?|case stud\w+|testimonials?|write|writing|provide\w*|suppl\w+|attached|material)\b/i,
  audience: /\b(users?|customers?|visitors?|audience|clients?|students?|members?|people|buyers?|target|who|book\w*|buy\w*|sign\w*|call\w*|goal|conversion|our|their|bakery|business|company|school|shop)\b/i,
};

// Returns { ok, reason } for an AI-proposed item.
export function supportsDecision(decision, quote) {
  const q = String(quote ?? '');
  if (decision === 'budget') return MONEY_ANY.test(q) ? { ok: true } : { ok: false, reason: 'quote does not look like a budget or price' };
  if (decision === 'deadline') return TIME_ANY.test(q) ? { ok: true } : { ok: false, reason: 'quote does not look like a date or timing' };
  const own = OWN[decision];
  if (own && own.test(q)) return { ok: true };
  if (MONEY_STRONG.test(q)) return { ok: false, reason: 'quote is a price, not evidence for this decision' };
  if (TIME_STRONG.test(q)) return { ok: false, reason: 'quote is a date or duration, not evidence for this decision' };
  return { ok: true };
}
