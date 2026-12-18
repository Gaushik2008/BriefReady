const BADGE = {
  confirmed: { text: 'Confirmed', cls: 'bg-blue-50 text-accent' },
  unclear: { text: 'Unclear', cls: 'bg-white text-accent ring-1 ring-inset ring-blue-300' },
  missing: { text: 'Missing', cls: 'bg-slate-100 text-slate-600' },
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
        <table className="decision-table w-full text-left text-sm">
          <caption className="sr-only">Each decision, its status and the client's words</caption>
          <colgroup><col /><col /><col /></colgroup>
          <thead>
            <tr className="border-b border-slate-200 text-slate-600">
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
        <p className="mt-3 text-sm text-slate-600 tabular-nums">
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
      <tr className="border-b border-slate-100 align-top">
        <th id={`decision-${r.id}`} scope="row" className="py-3 pr-2 font-semibold text-ink sm:pr-3">{r.label}</th>
        <td className="py-3 pr-2 sm:pr-3">
          <span className={`inline-block shrink-0 whitespace-nowrap rounded px-1.5 py-0.5 text-xs font-bold ${BADGE[r.status].cls}`}>
            {BADGE[r.status].text}
          </span>
          <span className="ml-2 hidden text-xs text-slate-600 lg:inline">{evidenceLabel(r)}</span>
        </td>
        <td className="py-3 text-ink max-w-[300px]">
          {r.quote ? (
            <>
              <q className="inline" title={r.quote}>{r.quote}</q>
              {r.match === 'approximate' && <span className="ml-2 text-xs text-slate-600">(approximate match)</span>}
            </>
          ) : (
            <em className="text-slate-600">{r.text}</em>
          )}
          <button
            type="button"
            aria-expanded={open}
            aria-describedby={`decision-${r.id}`}
            aria-controls={`why-${r.id}`}
            onClick={onToggle}
            className="block text-sm text-accent hover:underline"
          >
            {open ? 'Hide evidence' : 'Why?'}
          </button>
        </td>
      </tr>
        <tr id={`why-${r.id}`} hidden={!open} className="border-b border-slate-100 bg-slate-50">
          <td colSpan={3} className="px-3 py-3 text-sm text-ink">
            <p><strong>{info.label}.</strong> {info.summary}</p>
            {info.why && <p className="mt-1 text-slate-700">Why it matters: {info.why}</p>}
          </td>
        </tr>
    </>
  );
}
