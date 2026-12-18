// Scope boundaries and draft acceptance criteria. Plain text only; every line quotes the client.
export default function ScopePanel({ boundaries, criteria }) {
  const { included, excluded, needsAgreement, later = [] } = boundaries;
  return (
    <section className="panel" aria-labelledby="scope-title">
      <h2 id="scope-title" className="text-lg font-semibold text-ink">Scope boundaries</h2>
      <p className="mt-1 text-sm text-slate-600">Scope is the work you agree to deliver. Check what the client requested, what they ruled out and what you still need to ask.</p>

      <div className="scope-lists">
        <div>
          <h3 className="text-sm font-semibold text-ink">Included (client stated)</h3>
          <ul className="mt-1 space-y-1 text-sm text-ink">
            {included.length === 0 && <li className="italic text-slate-600">Nothing confirmed yet.</li>}
            {included.map((i) => <li key={i.label}><strong>{i.label}:</strong> <q>{i.quote}</q></li>)}
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-ink">Excluded by the client</h3>
          <ul className="mt-1 space-y-1 text-sm text-ink">
            {excluded.length === 0 && <li className="italic text-slate-600">The client has excluded nothing. Confirm extras before including them.</li>}
            {excluded.map((e) => <li key={e.quote}><q>{e.quote}</q></li>)}
          </ul>
          {later.length > 0 && (
            <>
              <h3 className="mt-3 text-sm font-semibold text-ink">Later phase (not counted)</h3>
              <ul className="mt-1 space-y-1 text-sm text-ink">{later.map((l) => <li key={l.label}><strong>{l.label}:</strong> <q>{l.quote}</q></li>)}</ul>
            </>
          )}
        </div>
        <div>
          <h3 className="text-sm font-semibold text-ink">Needs agreement</h3>
          <ul className="mt-1 space-y-1 text-sm text-ink">
            {needsAgreement.length === 0 && <li className="italic text-slate-600">Nothing open.</li>}
            {needsAgreement.map((n, i) => <li key={`${n.label}-${i}`}><strong>{n.label}:</strong> {n.reason}</li>)}
          </ul>
        </div>
      </div>

      <h2 className="mt-6 text-lg font-semibold text-ink">Draft acceptance criteria</h2>
      <p className="mt-1 text-sm text-slate-600">Use these checks to agree with the client on what counts as finished. Only confirmed details appear here.</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink">
        {criteria.length === 0 && <li className="italic text-slate-600">No confirmed decisions yet.</li>}
        {criteria.map((c) => <li key={c.label}>{c.criterion}</li>)}
      </ul>
    </section>
  );
}
