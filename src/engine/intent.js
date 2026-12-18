// Keep original offsets so evidence can be checked against the unmodified request.
export function activeText(text) {
  return text.replace(/[^.!?\n]+/g, sentence => {
    const discarded = /\b(?:ignore (?:the |our )?(?:old|prior|previous) (?:request|brief)|(?:sample|example) brief (?:says|mentions)|quotation from an unrelated|abandoned (?:that|the) plan|competitor has|that is not our request|not (?:our|the actual) (?:brief|request)|we do not want one)\b/i;
    if (!discarded.test(sentence)) return sentence;
    const pivot = sentence.search(/\b(?:instead (?:build|create|make|develop)|our actual project|we (?:now )?(?:need|want)|(?:build|create|make|develop) (?:a|an) [^,;]+$)/i);
    const split = pivot > 0 && discarded.test(sentence.slice(0, pivot)) ? pivot : sentence.length;
    return ' '.repeat(split) + sentence.slice(split);
  });
}

const ACTION = /\b(?:shows?|displays?|search|retrieve|approves?|schedule|scan|record|track|report|manages?|view|download|upload|sort(?:ing)?|extracts?|answers?|query|count(?:ing)?|flags?|sends?|routes?|copy|collect|archives?|generates?|reads?|players|practice|book|log(?:ging)?|process(?:ing)?|organise|filter|export|monitor|sync|notify|edit|save|compare|assign|review|remind|transcribe|research)\b/i;
const WEAK = /\b(?:maybe|might|could|possibly|optional|later|phase (?:two|2)|future|if|unless|unsure|vague|someday|unknown|undecided|tbd|discuss|decided|not|never|without|exclude|no|don't|or|ignore|example|pretend|should we)\b/i;
const ADMIN = /\b(?:deadline|budget|launch date|delivery date|pounds|rupees|weeks?|months?|days?|supply all|provide all|logo|photos|brand colours|theme|typography|fonts?|palette|colou?rs?|dark and light|clean|modern|stylish|professional|beautiful|affordable)\b|[₹$£€]/i;

// Recognise concrete lists and user actions beyond the fixed keyword vocabulary.
export function featureSpan(text) {
  for (const raw of activeText(text).split(/[.!?;\n]/)) {
    // Keep a trailing commercial constraint or exclusion out of feature evidence.
    const sentence = raw.split(/,\s*(?=(?:but\s+)?(?:no\b|without\b|budget\b|deadline\b|launch by\b|due by\b|excluding\b|[$₹£€]))/i)[0];
    // Keep the leading verb and its object together in coordinated requests.
    // A later "for" or "to" can otherwise discard the first feature.
    const request = sentence.trim().replace(/^(?:please\s+|we\s+(?:need\s+to|must)\s+)/i, '');
    if (request.length <= 240 && !WEAK.test(sentence) && !ADMIN.test(request)
        && !/\b(?:excluding|except|instead|but|remove|omit|avoid|defer|skip|pending|possibly|tentative)\b/i.test(request)
        && /^(?:add|include|require|show|display|enable|allow|let|provide|support|send|track|filter|generate|create|export|record|notify|manage)\s+/i.test(request)
        && /\s(?:and|&)\s/i.test(request)
        && request.split(/\s+(?:and|&)\s+/i).every(part => /[a-z]{3}/i.test(part))
        && (ACTION.test(request) || /\b(?:calendar|reminders?|dashboard|log-?in|forms?|reports?|directory|notifications?|accounts?|checkout|faq|search|payments?|bookings?)\b/i.test(request))) {
      return request;
    }
    const cue = /\b(?:with|including|includes?|features?:|that|where|should|must|to|for|needs|containing)\s+/gi;
    for (const m of sentence.matchAll(cue)) {
      const span = sentence.slice(m.index + m[0].length).trim();
      if (span.length < 6 || span.length > 240 || WEAK.test(sentence) || ADMIN.test(span)) continue;
      // "For our organisation, the deliverable is ..." is introductory context.
      if (/^for\s/i.test(m[0]) && /,\s*(?:the |our )?(?:deliverable|project|product|goal)\s+is\b/i.test(span)) continue;
      const list = span.split(/,\s*(?:and\s+)?|\s+(?:and|&)\s+/i);
      const concrete = list.length >= 2 && list.every(part => /[a-z]{3}/i.test(part))
        && !/\b(?:with|including|that|where|needs?|should|must|we want|we need)\b/i.test(span);
      if (/^(?:answers? .+ questions|(?:an? )?(?:[a-z]+ ){0,3}(?:registration|enquiry|feedback|application) form)$/i.test(span)) return span;
      if (concrete && (ACTION.test(span) || /^(?:with|including|includes?|features?:|containing|needs?)\s/i.test(m[0]))) return span;
    }
  }
  return null;
}
