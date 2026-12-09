const BADGE = {
  confirmed: { text: 'Confirmed', cls: 'bg-green-700 text-white' },
  unclear: { text: 'Unclear', cls: 'bg-orange-700 text-white' },
  missing: { text: 'Missing', cls: 'bg-red-700 text-white' },
};

// Shows each of the seven decisions with its status and the client's own words.
// Output is rendered as plain text (React escapes it); quotes are never treated as HTML.
export default function DecisionTable({ rows, droppedCount = 0 }) {
  return (
    <section className="rounded-lg border border-stone-300 bg-white p-5" aria-labelledby="decisions-title">
      <h2 id="decisions-title" className="text-lg font-semibold text-slate-900">The seven decisions</h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Each decision, its status and the client's words</caption>
          <thead>
            <tr className="border-b border-stone-300 text-stone-600">
              <th scope="col" className="py-2 pr-3 font-medium">Decision</th>
              <th scope="col" className="py-2 pr-3 font-medium">Status</th>
              <th scope="col" className="py-2 font-medium">Client's words</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-stone-200 align-top">
                <th scope="row" className="py-2 pr-3 font-semibold text-slate-900">{r.label}</th>
                <td className="py-2 pr-3">
                  <span className={`inline-block rounded px-2 py-0.5 text-xs font-bold uppercase ${BADGE[r.status].cls}`}>
                    {BADGE[r.status].text}
                  </span>
                </td>
                <td className="py-2 text-slate-900">
                  {r.quote ? (
                    <>
                      <q>{r.quote}</q>
                      {r.match === 'approximate' && <span className="ml-2 text-xs text-stone-500">(approximate match)</span>}
                    </>
                  ) : (
                    <em className="text-stone-500">{r.text}</em>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {droppedCount > 0 && (
        <p className="mt-3 text-sm text-stone-600">
          {droppedCount} {droppedCount === 1 ? 'item' : 'items'} dropped: no matching quote in the request.
        </p>
      )}
    </section>
  );
}
