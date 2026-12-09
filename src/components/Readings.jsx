// Two readings: how a builder and a client could each read a vague decision.
// Possible readings only, labelled as such. Plain text, never added to the brief.
export default function Readings({ readings }) {
  if (readings.length === 0) return null;
  return (
    <section className="rounded-lg border border-stone-300 bg-white p-5" aria-labelledby="readings-title">
      <h2 id="readings-title" className="text-lg font-semibold text-slate-900">Two readings of the gaps</h2>
      <p className="mt-1 text-sm text-stone-600">
        Possible interpretations, not what the client said. This is why the gaps are risky to quote on.
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Builder reading and client reading for each unclear or missing decision</caption>
          <thead>
            <tr className="border-b border-stone-300 text-stone-600">
              <th scope="col" className="py-2 pr-3 font-medium">Decision</th>
              <th scope="col" className="py-2 pr-3 font-medium">Builder could read</th>
              <th scope="col" className="py-2 font-medium">Client could read</th>
            </tr>
          </thead>
          <tbody>
            {readings.map((r) => (
              <tr key={r.id} className="border-b border-stone-200 align-top">
                <th scope="row" className="py-2 pr-3 font-semibold text-slate-900">
                  {r.label}
                  {r.said && <span className="block text-xs font-normal text-stone-500">said: <q>{r.said}</q></span>}
                </th>
                <td className="py-2 pr-3 text-slate-900">{r.builder}</td>
                <td className="py-2 text-slate-900">{r.client}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
