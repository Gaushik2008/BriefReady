// Scope boundaries: what is in, what the client excluded, and what still needs agreement.
// Built only from the client's own words and the current labels. Nothing is assumed:
// if the client excluded nothing, "excluded" is empty rather than guessed.
const EXCLUSION = /\b(?:no need for|do not need|don't need|not including|excluding|without|no)\s+[a-z][a-z0-9 \-]{2,40}?(?=[.,;:!?\n]|\s+(?:and|or|but)\b|$)/gi;
// "no" alone is too common ("no later than"), so a match must not be a time or number phrase.
const NOISE = /\b(?:no later|no more than|no less than|no longer|no problem|no worries|no rush)\b/i;

export function buildScopeBoundaries({ rows, texts = [], newScope = [], later = [] }) {
  const included = rows.filter((r) => r.status === 'confirmed' && r.quote).map((r) => ({ label: r.label, quote: r.quote }));

  const needsAgreement = [
    ...rows
      .filter((r) => r.status !== 'confirmed')
      .map((r) => ({ label: r.label, reason: r.quote ? `vague: the client said "${r.quote}"` : 'not stated' })),
    ...newScope.map((s) => ({ label: s.label, reason: `new in a reply: "${s.quote}". ${s.why}` })),
  ];

  const excluded = [];
  const seen = new Set();
  for (const t of texts) {
    for (const m of t.matchAll(EXCLUSION)) {
      const quote = m[0].trim();
      if (NOISE.test(quote) || seen.has(quote.toLowerCase())) continue;
      seen.add(quote.toLowerCase());
      excluded.push({ quote });
      if (excluded.length >= 6) break;
    }
  }
  return { included, excluded, needsAgreement, later: later.map((s) => ({ label: s.label, quote: s.quote })) };
}
