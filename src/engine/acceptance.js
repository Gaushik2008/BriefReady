// Draft acceptance criteria, one per Confirmed decision, each quoting the client's own words.
// They are templates over what the client actually said: no thresholds or features are invented.
// Unclear and Missing decisions get none; settle them first.
const TEMPLATES = {
  type: (q) => `The deliverable is the kind of thing the client named: "${q}".`,
  style: (q) => `The look follows the client's stated direction ("${q}") and the client approves it in writing.`,
  deadline: (q) => `Delivery meets the client's stated timing: "${q}".`,
  scope: (q) => `Everything the client listed ("${q}") is present and works, and the client signs off each item.`,
  budget: (q) => `Total charges stay within the client's stated budget: "${q}".`,
  content: (q) => `Text, logo and images come from the source the client stated ("${q}"), and any gap is agreed in writing.`,
  audience: (q) => `The finished work serves the audience and goal the client stated ("${q}"), and the client confirms it.`,
};

export function acceptanceCriteria(rows) {
  return rows
    .filter((r) => r.status === 'confirmed' && r.quote && TEMPLATES[r.id])
    .map((r) => ({ label: r.label, criterion: TEMPLATES[r.id](r.quote), quote: r.quote }));
}
