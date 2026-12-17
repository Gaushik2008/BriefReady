// Keyword fallback, used ONLY when the AI step is unavailable.
// Flags vague words the client actually wrote ("modern", "quickly") as Unclear, with the word as the quote.
// It never confirms anything and never infers; the core rules stay limited to explicit numbers and dates.

const VAGUE = [
  {
    decision: 'style',
    re: /\b(modern|attractive|professional|clean|sleek|stylish|beautiful|good[- ]looking|premium|eye[- ]catching|classy|trendy)\b/i,
  },
  {
    decision: 'deadline',
    re: /\b(quickly|asap|as soon as possible|as early as (?:you|we) can|soon|urgent(?:ly)?|fast|right away|immediately|in a hurry|quick turnaround|before (?:the )?(?:festival|holiday season|diwali)|by (?:the end of )?(?:next )?quarter|(?:in|within) a few weeks|next month|next quarter|next summer|before next summer|someday|in the future|deadline is flexible)\b/i,
  },
  {
    decision: 'budget',
    re: /\b(affordable|cheap(?:ly)?|low[- ]cost|reasonable (?:price|budget|cost)|flexible budget|budget (?:is )?flexible|budget but have not decided (?:how much|the amount)|not sure about the budget|budget is still being discussed|budget is not final|budget depends on the proposal|modest amount|money is tight|smaller budget)\b/i,
  },
];

export function vagueItems(text) {
  const out = [];
  for (const { decision, re } of VAGUE) {
    const m = re.exec(text);
    if (m) out.push({ decision, status: 'unclear', quote: m[0], source: 'keywords' });
  }
  return out;
}
