// Phase 2, step 3: the editable brief + checklist (README sections 4 and 16).
// Only Confirmed decisions enter the brief, with the client's own words.
// Unclear and Missing decisions never appear here; they become client questions instead.

export function createBrief(rows) {
  return rows
    .filter((r) => r.status === 'confirmed' && r.quote)
    .map((r) => ({
      id: r.id,
      label: r.label,
      text: r.quote,
      original: r.quote,
      done: false,
      manual: false,
      edited: false,
    }));
}

export function editItem(brief, id, text) {
  return brief.map((it) => (it.id === id ? { ...it, text, edited: text !== it.original } : it));
}

export function toggleDone(brief, id) {
  return brief.map((it) => (it.id === id ? { ...it, done: !it.done } : it));
}

// A line the user types in by hand (for example one the validator dropped). Marked as manual.
export function addManualItem(brief, label, text) {
  const l = String(label ?? '').trim();
  const t = String(text ?? '').trim();
  if (!l || !t) return brief;
  const ids = new Set(brief.map((item) => item.id));
  let n = 1;
  while (ids.has('manual-' + n)) n++;
  return [...brief, { id: `manual-${n}`, label: l, text: t, original: t, done: false, manual: true, edited: false }];
}

export function removeManualItem(brief, id) {
  return brief.filter((it) => !(it.manual && it.id === id));
}

export function restoreItem(brief, id) {
  return brief.map((it) => (it.id === id && !it.manual ? { ...it, text: it.original, edited: false } : it));
}

// Rebuild the brief from fresh rows (after a reply or an undo) without losing the user's work:
// edits and ticks survive when the client's words for that line did not change; manual lines always stay.
export function mergeBrief(oldBrief, rows) {
  const fresh = createBrief(rows);
  const merged = fresh.map((f) => {
    const old = oldBrief.find((o) => !o.manual && o.id === f.id);
    return old && old.original === f.original ? { ...f, text: old.text, edited: old.edited, done: old.done } : f;
  });
  return [...merged, ...oldBrief.filter((o) => o.manual)];
}
