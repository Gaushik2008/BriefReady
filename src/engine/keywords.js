// Instant extraction with no network: a short list of patterns for things clients say plainly.
// Every item quotes the client's exact words, and the validator still checks each quote against the text.
// It confirms only what is stated concretely (a named feature, a named page list, a dark theme) and marks a
// partial statement ("logo is attached") Unclear. It never infers. It will miss unusual
// phrasing; the AI read is for that.
const PAGE = '(?:home|about(?:\\s+us)?|services?|projects?|portfolio|work|pricing|blog|contact(?:\\s+us)?|faq|gallery|shop|products?|team|testimonials?)';

const PATTERNS = [
  { decision: 'style', status: 'confirmed', re: /\b(?:dark|light)\s+(?:theme|mode)\b|\bminimal(?:ist)?\b|\b(?:brand|colou?r)\s+(?:guide|guidelines|palette|scheme)\b|\bour\s+brand\s+colou?rs\b/gi },
  { decision: 'style', status: 'confirmed', re: /\b(?:pixel[- ]art|low[- ]poly|photorealistic|realistic(?:[- ]looking)?|cartoon|stylized|hand[- ]drawn|cel[- ]shaded|voxel)\b/gi },
  // A named theme says what it should resemble, not how it should look, so it is Unclear.
  { decision: 'style', status: 'unclear', re: /\b(?:[a-z]+[- ])?themed?\b|\b[a-z]+[- ]style(?:d)?\b/gi },
  { decision: 'scope', status: 'confirmed', re: new RegExp(`\\b${PAGE}(?:\\s*(?:,|and|&)\\s*${PAGE}){2,}\\b`, 'gi') },
  { decision: 'scope', status: 'confirmed', re: /\b(?:contact\s+form|whats\s?app\s+(?:button|chat|link)|booking\s+(?:form|system)|log-?in|sign-?up|shopping\s+cart|search\s+bar|gallery|testimonials?|newsletter\s+(?:sign-?up|form))\b/gi },
  { decision: 'scope', status: 'confirmed', re: /\b(?:online\s+payments?|payment\s+(?:gateway|integration|processing)|admin\s+(?:dashboard|panel|area)|gift\s+cards?|crafting|inventory|refunds?|shipping|order\s+(?:tracking|management)|(?:user|customer)\s+accounts?|offline\s+mode)\b/gi },
  { decision: 'scope', status: 'unclear', re: /\b(?:not sure (?:about|what)|don['’]?t know what|have not decided|not decided|still (?:need to )?decid(?:e|ed)|still open|not final|no clear|not clear|need to define|scope is unclear|scope is not clear|confirm)\b[^.!?;\n]{0,60}\b(?:pages?|sections?|screens?|scope|features?|requirements?|data|track)\b|\b(?:pages?|sections?|screens?|scope|features?|requirements?|data|page plan)\b[^.!?;\n]{0,50}\b(?:details? (?:are )?vague|not sure|not decided|still open|not final|not clear|not know|no clear|later|yet)\b|\b(?:no page plan yet|pages? to be decided|need to define it|details? (?:are )?vague)\b/gi },
  { decision: 'scope', status: 'unclear', re: /\b(?:faster|speed(?:ier)?|load(?:ing)? quickly|improve (?:the )?(?:site|website|app) performance|better performance)\b/gi },
  { decision: 'audience', status: 'confirmed', re: /\b(?:customers|visitors|users|clients|students|patients)\s+(?:should|must|can|will|need to|want to)\s+be able to\s+[^.,;!?\n]{3,60}/gi },
  // "for dental clinic" names who the project is for, but not who uses it or what they should do, so it is Unclear.
  { decision: 'audience', status: 'unclear', re: /\bfor\s+(?:(?:a|an|our|my|the)\s+)?(?:[a-z]+\s+){0,2}(?:clinics?|dentists?|restaurants?|caf[eé]s?|bakery|bakeries|schools?|salons?|gyms?|studios?|agency|agencies|firms?|hotels?|hospitals?|startups?|charity|church|college|university|lawyers?|doctors?|customers|students|patients)\b/gi },
  { decision: 'content', status: 'confirmed', re: /\b(?:we|i)\s+(?:already\s+)?(?:have|will\s+(?:provide|supply|send))\s+(?:the\s+|all\s+)?(?:our\s+|my\s+)?(?:[a-z]+\s+){0,3}(?:logo|photos?|images?|text|content|copy|brand\s+guide)\b/gi },
  { decision: 'content', status: 'confirmed', re: /\b(?:design|create|write|produce)\s+(?:a\s+|the\s+|new\s+|our\s+)*(?:logo|photos?|images?|text|content|copy)\b/gi },
  { decision: 'content', status: 'unclear', re: /\b(?:logo|photos?|images?|brand\s+guide|files?)\s+(?:is|are)\s+attached\b|\battached\s+(?:logo|photos?|images?|brand\s+guide|files?)\b/gi },
];

export function keywordExtract(text) {
  const out = [];
  for (const { decision, status, re } of PATTERNS) {
    for (const m of text.matchAll(re)) out.push({ decision, status, quote: m[0].trim(), source: 'keywords' });
  }
  if (!out.some(item => item.decision === 'audience')) {
    const target = /\b(?:for (?:our |my |the )?(?:[a-z]+\s+){0,2}|(?:users|audience|customers) (?:are|is) )((?:students|users|customers|clients|patients|members|buyers|visitors|teachers|parents))\b/i.exec(text);
    if (target) out.push({ decision: 'audience', status: 'unclear', quote: target[1], source: 'keywords' });
  }
  return out;
}
