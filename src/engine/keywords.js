// Instant extraction with no network: a short list of patterns for things clients say plainly.
// Every item quotes the client's exact words, and the validator still checks each quote against the text.
// It confirms only what is stated concretely (a named feature, a named page list, a dark theme) and marks a
// partial statement ("logo is attached") Unclear. It never infers. It will miss unusual
// phrasing; the AI read is for that.
const PAGE = '(?:home|about(?:\\s+us)?|services?|projects?|portfolio|work|pricing|blog|contact(?:\\s+us)?|faq|gallery|shop|products?|team|testimonials?)';

const PATTERNS = [
  { decision: 'style', status: 'confirmed', re: /\b(?:dark|light)\s+(?:theme|mode)\b|\bminimal(?:ist)?\b|\b(?:brand|colou?r)\s+(?:guide|guidelines|palette|scheme)\b|\bour\s+brand\s+colou?rs\b/gi },
  // A named theme says what it should resemble, not how it should look, so it is Unclear.
  { decision: 'style', status: 'unclear', re: /\b(?:[a-z]+[- ])?themed?\b|\b[a-z]+[- ]style(?:d)?\b/gi },
  { decision: 'scope', status: 'confirmed', re: new RegExp(`\\b${PAGE}(?:\\s*(?:,|and|&)\\s*${PAGE}){2,}\\b`, 'gi') },
  { decision: 'scope', status: 'confirmed', re: /\b(?:contact\s+form|whats\s?app\s+(?:button|chat|link)|booking\s+(?:form|system)|log-?in|sign-?up|shopping\s+cart|search\s+bar|gallery|testimonials?|newsletter\s+(?:sign-?up|form))\b/gi },
  { decision: 'audience', status: 'confirmed', re: /\b(?:customers|visitors|users|clients|students|patients)\s+(?:should|must|can|will|need to|want to)\s+be able to\s+[^.,;!?\n]{3,60}/gi },
  // "for dental clinic" names who the project is for, but not who uses it or what they should do, so it is Unclear.
  { decision: 'audience', status: 'unclear', re: /\bfor\s+(?:(?:a|an|our|my|the)\s+)?(?:[a-z]+\s+){0,2}(?:clinics?|dentists?|restaurants?|caf[eé]s?|bakery|bakeries|schools?|salons?|gyms?|studios?|agency|agencies|firms?|hotels?|hospitals?|startups?|charity|church|college|university|lawyers?|doctors?|freelancers?|customers|students|patients)\b/gi },
  { decision: 'content', status: 'confirmed', re: /\b(?:we|i)\s+(?:already\s+)?(?:have|will\s+(?:provide|supply|send))\s+(?:the\s+|all\s+)?(?:our\s+|my\s+)?(?:[a-z]+\s+){0,3}(?:logo|photos?|images?|text|content|copy|brand\s+guide)\b/gi },
  { decision: 'content', status: 'unclear', re: /\b(?:logo|photos?|images?|brand\s+guide|files?)\s+(?:is|are)\s+attached\b|\battached\s+(?:logo|photos?|images?|brand\s+guide|files?)\b/gi },
];

export function keywordExtract(text) {
  const out = [];
  for (const { decision, status, re } of PATTERNS) {
    for (const m of text.matchAll(re)) out.push({ decision, status, quote: m[0].trim(), source: 'keywords' });
  }
  if (!out.some(item => item.decision === 'audience')) {
    const target = /\b(?:for (?:our |my |the )?|(?:users|audience|customers) (?:are|is) )((?:students|users|customers|clients|patients|members|buyers|visitors|teachers|parents))\b/i.exec(text);
    if (target) out.push({ decision: 'audience', status: 'unclear', quote: target[1], source: 'keywords' });
  }
  return out;
}
