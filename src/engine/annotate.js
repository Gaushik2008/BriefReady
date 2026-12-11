// Marks the client's own words inside the pasted request, for display.
// Display only: it never changes a label. Quotes that cannot be found verbatim (approximate matches) are skipped.
const PRIORITY = { confirmed: 0, unclear: 1 };

export function annotateRequest(text, rows) {
  const lower = text.toLowerCase();
  if (lower.length !== text.length) return [{ text, status: null }];

  const spans = [];
  for (const r of rows) {
    if (r.status === 'missing' || !r.quote) continue;
    for (const frag of r.quote.split(/\s*(?:\u2026|\.{3})\s*/)) {
      const f = frag.trim().toLowerCase();
      if (!f) continue;
      const i = lower.indexOf(f);
      if (i >= 0) spans.push({ start: i, end: i + f.length, status: r.status, id: r.id });
    }
  }
  // Overlaps: Confirmed wins, then the longer span, then the earlier one.
  spans.sort((a, b) => PRIORITY[a.status] - PRIORITY[b.status] || b.end - b.start - (a.end - a.start) || a.start - b.start);
  const taken = [];
  for (const s of spans) if (!taken.some((t) => s.start < t.end && s.end > t.start)) taken.push(s);
  taken.sort((a, b) => a.start - b.start);

  const out = [];
  let pos = 0;
  for (const s of taken) {
    if (s.start > pos) out.push({ text: text.slice(pos, s.start), status: null });
    out.push({ text: text.slice(s.start, s.end), status: s.status, id: s.id });
    pos = s.end;
  }
  if (pos < text.length) out.push({ text: text.slice(pos), status: null });
  return out;
}
