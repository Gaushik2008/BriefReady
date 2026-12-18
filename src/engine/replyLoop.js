import { budgetHint } from './budgetHint.js';
// Reply loop, audit trail, undo, contradictions and new-scope flags (README section 9).
//
// Rules:
//  - A decision changes only if the reply gives a quote for it (the validator already ran on the
//    reply text when `replyRows` were built), and the status or quote actually differs.
//  - Decisions the reply does not mention keep their old status and quote.
//  - A Confirmed value is never silently replaced. If the reply gives a different Confirmed value:
//      * with a clear change marker ("actually", "instead", "changed"...) it is applied and recorded as a change;
//      * otherwise it becomes a pending conflict the user must accept or keep.
//    The original request, every reply and every earlier value stay available.
//  - Features the reply introduces that nobody mentioned before are flagged as new scope.
//  - Every change can be undone (and redone) on its own. Nothing here touches a server.
import { computeRisk } from './risk.js';
import { classifyScope } from './scopeCreep.js';
import { changeCue, conflicting, delta } from './facts.js';

const WORD = { confirmed: 'Confirmed', unclear: 'Unclear', missing: 'Missing' };
const RANK = { missing: 0, unclear: 1, confirmed: 2 };

export function createLoop(rows, original = '') {
  return { base: rows.map((r) => ({ ...r })), original, replies: [], changes: [], conflicts: [] };
}

function applyChanges(base, changes, upToReply = Infinity) {
  const rows = base.map((r) => ({ ...r }));
  for (const c of changes) {
    if (c.undone || c.reply > upToReply) continue;
    const i = rows.findIndex((r) => r.id === c.decision);
    if (i >= 0) {
      rows[i] = { ...c.after };
      // Compose two literal fragments only in the view. The saved reply retains its own exact quote.
      if (c.decision === 'budget' && budgetHint(c.before)?.startsWith('Which currency')
          && /^(INR|USD|EUR|GBP|rupees|dollars|euros|pounds|₹|\$|€|£)$/i.test(c.after.quote)) {
        rows[i].quote = c.before.quote + ' … ' + c.after.quote;
      }
    }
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
  const conflicts = [];
  const earlier = [loop.original ?? '', ...loop.replies.map((r) => r.text)];
  const scope = classifyScope(replyText, earlier);
  const featureWords = scope.map((x) => x.quote);

  const amount = now.find(r => r.id === 'budget');
  const currency = replyText.trim().match(/^(?:(?:the )?currency is |in )?(INR|USD|EUR|GBP|rupees|dollars|euros|pounds|₹|\$|€|£)[.!]?$/i);
  if (currency && budgetHint(amount)?.startsWith('Which currency')) {
    replyRows = replyRows.map(r => r.id !== 'budget' ? r : {
      id:'budget', label:amount.label, status:'confirmed', quote:currency[1],
      source:'reply', match:'exact', evidence:{strength:'Strong evidence',reason:'The client supplied the currency for the earlier amount.',conflicts:[]}
    });
  }
  for (const rr of replyRows) {
    if (rr.status === 'missing' || !rr.quote) continue;
    const before = now.find((r) => r.id === rr.id);
    if (!before) continue;
    if (before.status === rr.status && before.quote === rr.quote) continue;
    // A feature word is not the project type: "admin dashboard" or "a blog" in a reply names scope, not what is being built.
    if (rr.id === 'type' && featureWords.some((w) => w.toLowerCase().includes(String(rr.quote).toLowerCase()))) continue;

    // Two Confirmed values conflict only when their concrete facts differ (numbers, amounts, dates, durations, theme).
    const conflict = before.status === 'confirmed' && rr.status === 'confirmed' && Boolean(before.quote) && conflicting(rr.id, before.quote, rr.quote);
    const change = conflict ? delta(before.quote, rr.quote) : null;
    // A change marker counts only in the same clause as the new value: one "actually" never authorises other changes.
    const explicitRevision = before.status === 'confirmed' && rr.status === 'unclear'
      && before.quote !== rr.quote && Boolean(changeCue(replyText, rr.quote));
    const cue = conflict || explicitRevision ? changeCue(replyText, rr.quote) : null;
    if (conflict && !cue) {
      conflicts.push({ id: `r${n}-${rr.id}-conflict`, reply: n, decision: rr.id, label: before.label, previous: before.quote, incoming: rr.quote, delta: change, resolved: null });
      continue;
    }
    // Otherwise only real progress is recorded: never downgrade a decision, never log a rewording of the same fact.
    const withdrawal = rr.withdrawn && before.status === 'confirmed';
    if (!conflict && !explicitRevision && !withdrawal && RANK[rr.status] <= RANK[before.status]) continue;
    changes.push({
      id: `r${n}-${rr.id}`,
      reply: n,
      decision: rr.id,
      label: before.label,
      kind: conflict || explicitRevision ? 'changed' : 'resolved',
      cue,
      delta: change,
      before: { ...before },
      after: { ...rr, label: before.label, source: 'reply' },
      undone: false,
    });
  }

  return {
    ...loop,
    replies: [
      ...loop.replies,
      {
        n,
        text: replyText,
        newScope: scope.filter((x) => x.kind === 'new'),
        futureScope: scope.filter((x) => x.kind === 'future'),
        excludedScope: scope.filter((x) => x.kind === 'excluded'),
      },
    ],
    changes: [...loop.changes, ...changes],
    conflicts: [...(loop.conflicts ?? []), ...conflicts],
  };
}

// The user decides a pending conflict: 'accept' applies the new value, 'keep' leaves the original.
export function resolveConflict(loop, conflictId, choice) {
  const c = (loop.conflicts ?? []).find((x) => x.id === conflictId);
  if (!c || c.resolved || !['accept', 'keep'].includes(choice)) return loop;
  const before = currentRows(loop).find((r) => r.id === c.decision);
  const resolution = before?.quote === c.previous ? choice : 'superseded';
  const conflicts = loop.conflicts.map((x) => (x.id === conflictId ? { ...x, resolved: resolution } : x));
  if (resolution !== 'accept') return { ...loop, conflicts };
  const change = {
    id: `${c.id}-accepted`,
    reply: c.reply,
    decision: c.decision,
    label: c.label,
    kind: 'changed',
    delta: c.delta ?? null,
    before: { ...before },
    after: { ...before, status: 'confirmed', quote: c.incoming, source: 'reply', evidence: undefined },
    undone: false,
  };
  return { ...loop, conflicts, changes: [...loop.changes, change].sort((left, right) => left.reply - right.reply) };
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
        text:
          c.kind === 'changed' && c.before.status !== c.after.status
            ? `Reply ${rep.n} · ${c.label}: ${WORD[c.before.status]} → ${WORD[c.after.status]}${c.cue ? ` (${c.cue})` : ''}`
            : c.kind === 'changed'
              ? `Reply ${rep.n} · ${c.label} changed from "${c.before.quote}" to "${c.after.quote}"${c.delta ? ` (${c.delta})` : ''}`
            : `Reply ${rep.n} · ${c.label}: ${WORD[c.before.status]} → ${WORD[c.after.status]}`,
        quote: c.kind === 'changed' && c.before.status === c.after.status ? null : c.after.quote,
      });
    }
    for (const k of (loop.conflicts ?? []).filter((x) => x.reply === rep.n)) {
      trail.push({
        kind: 'conflict',
        conflictId: k.id,
        resolved: k.resolved,
        text: `Reply ${rep.n} · Conflict on ${k.label}: "${k.previous}" earlier, "${k.incoming}" now${k.delta ? ` (${k.delta})` : ''}`,
      });
    }
    for (const s of rep.newScope ?? []) {
      trail.push({ kind: 'scope', text: `Reply ${rep.n} · New scope: ${s.label}`, quote: s.quote, why: s.reversesExclusion ? `This reverses an earlier exclusion. ${s.why}` : s.why });
    }
    for (const s of rep.futureScope ?? []) trail.push({ kind: 'future', text: `Reply ${rep.n} · Possible future scope, not counted: ${s.label}`, quote: s.quote });
    for (const s of rep.excludedScope ?? []) trail.push({ kind: 'excluded', text: `Reply ${rep.n} · Client excluded: ${s.label}`, quote: s.quote });
    if (mine.length === 0) trail.push({ kind: 'note', text: `Reply ${rep.n} · No decision changed` });
    const after = applyChanges(loop.base, loop.changes, rep.n);
    const open = after.filter((r) => r.status !== 'confirmed').map((r) => r.label);
    if (open.length) trail.push({ kind: 'note', text: `Reply ${rep.n} · Still open: ${open.join(', ')}` });
    const from = computeRisk(statusesOf(applyChanges(loop.base, loop.changes, rep.n - 1))).score;
    const to = computeRisk(statusesOf(after)).score;
    trail.push({ kind: 'risk', text: `Reply ${rep.n} · Risk score: ${from} → ${to}` });
  }
  return trail;
}

// Where each feature stands after every reply, latest word wins: a feature added in one reply and pushed to "phase two"
// in a later one moves from new scope to later scope. Excluded features appear in neither list.
export function scopeState(loop) {
  const latest = new Map();
  for (const rep of loop.replies) {
    for (const s of rep.newScope ?? []) latest.set(s.id ?? s.label, { ...s, kind: 'new' });
    for (const s of rep.futureScope ?? []) latest.set(s.id ?? s.label, { ...s, kind: 'future' });
    for (const s of rep.excludedScope ?? []) latest.set(s.id ?? s.label, { ...s, kind: 'excluded' });
  }
  const all = [...latest.values()];
  return { newScope: all.filter((x) => x.kind === 'new'), later: all.filter((x) => x.kind === 'future') };
}
