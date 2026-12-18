import { useState } from 'react';
import { addManualItem, editItem, removeManualItem, restoreItem, toggleDone } from '../engine/brief.js';

// Editable brief and checklist. Confirmed points only; every line is editable.
// All text is rendered as plain text (React escapes it).
export function BriefList({ brief, onChange }) {
  return (
    <ul className="mt-3 space-y-3">
      {brief.map((it) => (
        <li key={it.id} className="rounded border border-slate-100 p-3">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor={`brief-${it.id}`} className="text-sm font-semibold text-ink">
              {it.label}
              {it.manual && <span className="ml-2 text-xs font-normal text-slate-600">(added by you)</span>}
              {it.edited && <span className="ml-2 text-xs font-normal text-slate-600">(edited)</span>}
            </label>
            <label className="flex min-h-11 shrink-0 cursor-pointer items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" aria-label={`Mark ${it.label} as checked`} checked={it.done} onChange={() => onChange(toggleDone(brief, it.id))} />
              Checked
            </label>
          </div>
          <input
            id={`brief-${it.id}`}
            type="text"
            value={it.text}
            onChange={(e) => onChange(editItem(brief, it.id, e.target.value))}
            className="mt-1 w-full rounded border border-slate-200 px-2 py-1 text-ink focus:outline-none focus:ring-2 focus:ring-accent"
          />
          <div className="mt-1 flex gap-3 text-xs">
            {it.edited && !it.manual && (
              <button type="button" className="text-accent underline" onClick={() => onChange(restoreItem(brief, it.id))}>
                Restore the client's words
              </button>
            )}
            {it.manual && (
              <button type="button" className="text-red-800 underline" onClick={() => onChange(removeManualItem(brief, it.id))}>
                Remove
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function BriefEditor({ brief, onChange }) {
  const [label, setLabel] = useState('');
  const [text, setText] = useState('');
  const canAdd = label.trim() && text.trim();

  function add(e) {
    e.preventDefault();
    if (!canAdd) return;
    onChange(addManualItem(brief, label, text));
    setLabel('');
    setText('');
  }

  return (
    <section className="panel" aria-labelledby="brief-title">
      <h2 id="brief-title" className="text-lg font-semibold text-ink">Draft brief and checklist</h2>
      <p className="mt-1 text-sm text-slate-600">
        Review each item against the client’s message and tick it when checked. Add a line for anything missed. Your edits are working notes, not client approval.
      </p>

      {brief.length === 0 ? (
        <p className="mt-3 text-sm text-slate-600">Nothing is confirmed yet. Send the questions and paste the reply.</p>
      ) : (
        <BriefList brief={brief} onChange={onChange} />
      )}

      <form onSubmit={add} className="mt-4 flex flex-wrap items-end gap-2" aria-label="Add a line by hand">
        <div>
          <label htmlFor="add-label" className="block text-xs font-medium text-ink">Label</label>
          <input id="add-label" value={label} onChange={(e) => setLabel(e.target.value)} className="min-h-11 w-full rounded border border-slate-300 px-2 py-1" />
        </div>
        <div className="min-w-0 grow">
          <label htmlFor="add-text" className="block text-xs font-medium text-ink">What the client said</label>
          <input id="add-text" value={text} onChange={(e) => setText(e.target.value)} className="min-h-11 w-full rounded border border-slate-300 px-2 py-1" />
        </div>
        <button type="submit" disabled={!canAdd} className="rounded bg-accent px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">
          Add line
        </button>
      </form>
    </section>
  );
}
