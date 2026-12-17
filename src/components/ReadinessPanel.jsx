const STATE = {
  ready: { text: 'Ready', cls: 'bg-green-700 text-white' },
  partial: { text: 'Partial', cls: 'bg-yellow-300 text-ink' },
  open: { text: 'Open', cls: 'bg-red-700 text-white' },
};

// Is this brief ready to start? Six dimensions, each tied to the client's words, with blockers and next actions.
export default function ReadinessPanel({ readiness }) {
  const r = readiness;
  const tone = r.ready ? 'text-ok' : r.percent >= 50 ? 'text-warn' : 'text-bad';
  return (
    <section className="panel" aria-labelledby="ready-title">
      <h2 id="ready-title" className="text-lg font-semibold text-ink">Ready to start?</h2>
      <p className="mt-1 text-ink tabular-nums">
        <strong className={tone}>{r.verdict}</strong>: {r.percent}% of the brief is pinned down.
        {r.blockers.length > 0 && <> Blocking: {r.blockers.join(', ')}.</>}
        {r.unresolvedConflicts > 0 && <> <span className="tabular-nums">{r.unresolvedConflicts}</span> conflicting {r.unresolvedConflicts === 1 ? 'statement' : 'statements'} to resolve.</>}
      </p>

      <ul className="mt-3 divide-y divide-slate-100 text-sm">
        {r.dimensions.map((d) => (
          <li key={d.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2">
            <span className="w-auto min-w-[120px] max-w-[40%] shrink-0 font-semibold text-ink">{d.label}</span>
            <span className={`rounded px-2 py-0.5 text-xs font-bold uppercase ${STATE[d.state].cls}`}>{STATE[d.state].text}</span>
            <span className="min-w-0 flex-1 text-ink">
              {d.evidence.length ? d.evidence.map((e, i) => <span key={i}>{i > 0 && ', '}<q>{e}</q></span>) : <em className="text-slate-600">not stated</em>}
              {d.conflicted && <span className="ml-2 text-xs font-semibold text-bad">conflict</span>}
            </span>
          </li>
        ))}
      </ul>

      {r.nextActions.length > 0 && (
        <>
          <h3 className="mt-4 text-sm font-semibold text-ink">Next actions</h3>
          <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm text-ink">
            {r.nextActions.map((a) => <li key={a.label}><strong>{a.label}:</strong> {a.action}</li>)}
          </ol>
        </>
      )}
      <details className="mt-3 text-sm text-slate-600">
        <summary className="cursor-pointer">How this is worked out</summary>
        <p className="mt-1">{r.method}</p>
      </details>
    </section>
  );
}
