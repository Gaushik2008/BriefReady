import { assessment } from './engine/verification.js';

function Evidence({ row, loop, result }) {
  const changes = loop.changes.filter(c => c.decision === row.id && !c.undone);
  const reply = changes.at(-1)?.reply;
  const text = (reply ? loop.replies.find(r => r.n === reply)?.text : loop.original || result?.text) ?? '';
  const pending = (loop.conflicts ?? []).filter(c => c.decision === row.id && !c.resolved);
  const conflicts = [...(row.evidence?.conflicts ?? []), ...pending.map(c => c.incoming)];
  const offset = row.evidence?.start ?? 0;
  const start = row.quote ? text.indexOf(row.quote, offset) : -1;
  const { strength, reason } = assessment(start < 0 ? {} : row, conflicts);
  return <details className="border-t border-slate-200 py-2">
    <summary className="cursor-pointer py-3 font-medium">{row.label} · {row.status} · {strength}</summary>
    <p>{reason}</p>
    <p className="my-2 text-sm text-slate-600">
      {reply ? 'Client reply ' + reply : 'Original request'} · Requirement v{changes.length + 1}
      {start >= 0 && ' · ' + (row.match ?? 'exact') + ' match'}
    </p>
    <blockquote className="whitespace-pre-wrap rounded bg-slate-50 p-3">
      {start < 0 ? text : <>{text.slice(0, start)}<mark>{row.quote}</mark>{text.slice(start + row.quote.length)}</>}
    </blockquote>
    {conflicts.map((quote, i) => <p key={i}>Competing evidence · “{quote}”</p>)}
    {pending.map(c => <p key={c.id}>Reply {c.reply} · Awaiting resolution</p>)}
  </details>;
}

export default function Review({ loop, rows, result }) {
  if (!loop) return null;
  const hidden = (result?.droppedCount ?? 0) - (result?.dropped?.length ?? 0);
  return <section className="my-5 min-w-0 rounded-lg border border-slate-300 bg-white p-4 text-ink [overflow-wrap:anywhere]">
    <h2 className="font-serif text-xl">Evidence inspector</h2>
    <p className="mb-3 text-sm text-slate-600">Open a decision to check the client’s words. Strength reflects rule checks and requires human review.</p>
    {rows.map(row => <Evidence key={row.id} {...{ row, loop, result }} />)}
    {!!result?.droppedCount && <details>
      <summary className="cursor-pointer py-3">Rejected proposals · {result.droppedCount}</summary>
      {result.dropped?.map((d,i) => <p key={i}>{d.decision} · {d.reason}</p>)}
      {hidden > 0 && <p>{hidden} failed server quote or category checks.</p>}
    </details>}
  </section>;
}
