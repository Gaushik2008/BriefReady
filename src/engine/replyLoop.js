// Phase 3, steps 3 and 4: reply loop, audit trail and undo (README section 9).
//
// Rules:
//  - A decision changes only if the reply gives a quote for it (the same validator already ran
//    on the reply text when `replyRows` were built), and the status or quote actually differs.
//  - Decisions the reply does not mention keep their old status and quote.
//  - Every change is recorded and can be undone (and redone) on its own.
//  - Nothing here touches a server; the state lives in page memory.
import { computeRisk } from './risk.js';

const WORD = { confirmed: 'Confirmed', unclear: 'Unclear', missing: 'Missing' };

export function createLoop(rows) {
  return { base: rows.map((r) => ({ ...r })), replies: [], changes: [] };
}

function applyChanges(base, changes, upToReply = Infinity) {
  const rows = base.map((r) => ({ ...r }));
  for (const c of changes) {
    if (c.undone || c.reply > upToReply) continue;
    const i = rows.findIndex((r) => r.id === c.decision);
    if (i >= 0) rows[i] = { ...c.after };
  }
  return rows;
}

export function currentRows(loop) {
  return applyChanges(loop.base, loop.changes);
}

export function statusesOf(rows) {
  return Object.fromEntries(rows.map((r) => [r.id, r.status]));
}

// replyRows: rows from labelRequest(replyText, ...) so every quote was validated against the reply.
export function applyReply(loop, replyText, replyRows) {
  const n = loop.replies.length + 1;
  const now = currentRows(loop);
  const changes = [];
  for (const rr of replyRows) {
    if (rr.status === 'missing' || !rr.quote) continue;
    const before = now.find((r) => r.id === rr.id);
    if (!before) continue;
    if (before.status === rr.status && before.quote === rr.quote) continue;
    changes.push({
      id: `r${n}-${rr.id}`,
      reply: n,
      decision: rr.id,
      label: before.label,
      before: { ...before },
      after: { ...before, status: rr.status, quote: rr.quote, match: rr.match, source: 'reply' },
      undone: false,
    });
  }
  return {
    ...loop,
    replies: [...loop.replies, { n, text: replyText }],
    changes: [...loop.changes, ...changes],
  };
}

export function toggleChange(loop, changeId) {
  return { ...loop, changes: loop.changes.map((c) => (c.id === changeId ? { ...c, undone: !c.undone } : c)) };
}

// Plain-language audit trail. Risk lines are derived, so they stay correct after an undo.
export function auditTrail(loop) {
  const trail = [];
  for (const rep of loop.replies) {
    const mine = loop.changes.filter((c) => c.reply === rep.n);
    for (const c of mine) {
      trail.push({
        kind: 'change',
        changeId: c.id,
        undone: c.undone,
        text: `Reply ${rep.n} · ${c.label}: ${WORD[c.before.status]} → ${WORD[c.after.status]}`,
        quote: c.after.quote,
      });
    }
    if (mine.length === 0) trail.push({ kind: 'note', text: `Reply ${rep.n} · No decision changed` });
    const from = computeRisk(statusesOf(applyChanges(loop.base, loop.changes, rep.n - 1))).score;
    const to = computeRisk(statusesOf(applyChanges(loop.base, loop.changes, rep.n))).score;
    trail.push({ kind: 'risk', text: `Reply ${rep.n} · Risk score: ${from} → ${to}` });
  }
  return trail;
}
