// Independent of the extraction model. A paraphrase can suggest a question,
// but only source spans accepted by validator.js can support a decision.
const RANGE = /\d[\d,.]*\s*(?:k|m|lakhs?)?\s*(?:[-–—]|to\b)\s*(?:[$₹€£]|USD|INR|GBP|EUR)?\s*\d|\bbetween\b.+\band\b.+\d|\b(?:under|below|less than|up to|at most|no more than)\s*(?:[$₹€£]|USD|INR|GBP|EUR)?\s*\d/i;
const LATER = /\b(?:later|defer(?:red)?|phase (?:two|2)|next phase|eventually|optional|except|pending|subject to|provided that|depending on)\b/i;

function invalidDate(quote) {
  const iso = quote.match(/\b(\d{4})-(\d\d)-(\d\d)\b/);
  if (iso) {
    const date = new Date(iso[0] + 'T00:00:00Z');
    return !Number.isFinite(+date) || !date.toISOString().startsWith(iso[0]);
  }
  const month = quote.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i);
  const day = quote.match(/\b(\d{1,2})(?:st|nd|rd|th)?\b/i);
  if (!month || !day) return false;
  const year = Number(quote.match(/\b\d{4}\b/)?.[0] ?? 2000);
  const index = 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(month[1].toLowerCase()) / 3;
  return +day[1] < 1 || +day[1] > new Date(Date.UTC(year, index + 1, 0)).getUTCDate();
}

export function verifyContext(item, context, prefix) {
  const { decision, quote } = item;
  const reject = reason => ({ reject: reason });
  const qualify = reason => ({ reason });
  // Keep unrelated facts on either side of a conjunction independent.
  const offset = context.indexOf(quote);
  const left = context.slice(0, offset).split(/\b(?:and|but|while|whereas)\b/i).at(-1);
  const right = context.slice(offset + quote.length).split(/\b(?:and|but|while|whereas)\b/i)[0];
  const local = left + quote + right;
  if (decision === 'budget' && !/\b(?:project budget|budget (?:is |of )?[$₹€£])\b/i.test(local)
      && /\b(?:sells?|selling|sold|retails?|retailing|unit price|priced at|list price|sale price|revenue|spent|last year|per item|each|product price|salary|subscription fee|plan costs?|membership costs?)\b/i.test(local))
    return reject('This amount describes another transaction.');
  if (decision === 'deadline') {
    if (/\b(?:ago|response time|reply time|sla|response target|responds?|repl(?:y|ies)|responding|turnaround for support|last year|last month|previously|warranty|trial period)\b/i.test(local))
      return reject('This time describes history or a service period.');
    if (invalidDate(quote)) return qualify('The calendar date is invalid.');
  }
  if (decision === 'type' && /\b(?:ai|api|pages?|dashboard|bot|store|portal|blog|chatbot)\b/i.test(quote)
      && /\b(?:add|include|integrate|feature|with|including)\b/i.test(context.slice(0, context.search(/\b(?:ai|api|pages?|dashboard|bot|store|portal|blog|chatbot)\b/i))))
    return /\b(?:app|website|platform|software|system)\b/i.test(quote)
      ? qualify('The existing product is named but the new capability needs clarification.')
      : reject('A feature alone does not identify the project.');
  if (item.source === 'llm') {
    if (decision === 'audience' && /^(?:our|their|who|business|company|shop|school)$/i.test(quote))
      return reject('No audience or user goal is identified.');
    if (decision === 'scope' && /^(?:build|add|include|website|site|app|better|faster)$/i.test(quote))
      return qualify('The deliverable needs a boundary.');
  }
  const interval = /\bbetween\b/i.test(left) ? context : local;
  if (['budget', 'deadline', 'scope'].includes(decision) && RANGE.test(interval.replace(/\b\d{4}-\d\d-\d\d\b/g, '')))
    return qualify('A range needs agreement on a specific limit.');
  if (LATER.test(local) || /\b(?:if|unless|provided|assuming)\b[^,;.!?\n]*,\s*$/i.test(prefix))
    return qualify('Conditional, excepted or future work needs confirmation.');
  return {};
}

export function assessment(row, conflicts = []) {
  if (!row.quote) return { strength: 'Unsupported', reason: 'No verified source span.' };
  if (conflicts.length) return { strength: 'Conflicting evidence', reason: 'Resolve the competing statements.' };
  if (row.status === 'confirmed') return { strength: 'Strong evidence', reason: 'Source wording and category passed the specificity and context checks.' };
  if (row.withdrawn) return { strength: 'Weak evidence', reason: 'The client negated or withdrew this requirement.' };
  return { strength: row.downgraded ? 'Partial evidence' : 'Weak evidence',
    reason: row.downgraded || 'The source leaves this decision open.' };
}

export function candidateRecord(item, proposed, index) {
  const quote = item.quote ?? '';
  return {
    id: [item.decision, item.source, item.start ?? index].join('-'),
    category: item.decision, proposedValue: proposed.quote, proposedStatus: proposed.status,
    quote, start: item.start, end: item.end, source: item.source,
    numbers: quote.match(/\d+(?:[,.]\d+)*|\b(?:one|two|three|four|five|six|seven|eight|nine|ten)\b/gi) ?? [],
    uncertain: item.status !== 'confirmed', qualifier: item.downgraded ?? null,
    outcome: item.status === proposed.status ? 'accepted' : 'downgraded',
  };
}
