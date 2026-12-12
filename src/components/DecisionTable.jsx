const BADGE = {
  confirmed: { text: 'Confirmed', cls: 'bg-green-700 text-white' },
  unclear: { text: 'Unclear', cls: 'bg-accent text-white' },
  missing: { text: 'Missing', cls: 'bg-red-700 text-white' },
};

import { useState } from 'react';
import { evidenceLabel, explainRow } from '../engine/evidence.js';

// Shows each of the seven decisions with its status and the client's own words.
// Output is rendered as plain text (React escapes it); quotes are never treated as HTML.
export default function DecisionTable({ rows, droppedCount = 0 }) {
  const [open, setOpen] = useState(null);
  return (
    <section className="panel" aria-labelledby="decisions-title">
      <h2 id="decisions-title" className="text-lg font-semibold text-ink">The seven decisions</h2>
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
              <Row key={r.id} r={r} open={open === r.id} onToggle={() => setOpen(open === r.id ? null : r.id)} />
            ))}
          </tbody>
        </table>
      </div>
      {droppedCount > 0 && (
        <p className="mt-3 text-sm text-stone-600">
          {droppedCount} {droppedCount === 1 ? 'item' : 'items'} dropped: the quote was not in the request, or did not support the decision.
        </p>
      )}
    </section>
  );
}

function Row({ r, open, onToggle }) {
  const info = explainRow(r);
  return (
    <>
      <tr className="border-b border-stone-200 align-top">
        <th scope="row" className="py-2 pr-3 font-semibold text-ink">{r.label}</th>
        <td className="py-2 pr-3">
          <span className={`inline-block rounded px-2 py-0.5 text-xs font-bold uppercase ${BADGE[r.status].cls}`}>
            {BADGE[r.status].text}
          </span>
          <span className="mt-1 block text-xs text-stone-600">{evidenceLabel(r)}</span>
        </td>
        <td className="py-2 text-ink">
          {r.quote ? (
            <>
              <q>{r.quote}</q>
              {r.match === 'approximate' && <span className="ml-2 text-xs text-stone-600">(approximate match)</span>}
            </>
          ) : (
            <em className="text-stone-600">{r.text}</em>
          )}
          <button
            type="button"
            aria-expanded={open}
            aria-controls={`why-${r.id}`}
            onClick={onToggle}
            className="ml-3 text-xs text-orange-800 underline"
          >
            {open ? 'Hide evidence' : 'Why?'}
          </button>
        </td>
      </tr>
      {open && (
        <tr id={`why-${r.id}`} className="border-b border-stone-200 bg-stone-50">
          <td colSpan={3} className="px-3 py-3 text-sm text-ink">
            <p><strong>{info.label}.</strong> {info.summary}</p>
            {info.why && <p className="mt-1 text-stone-700">Why it matters: {info.why}</p>}
          </td>
        </tr>
      )}
    </>
  );
}
