import { useState } from 'react';

// Paste the client's reply, see what changed, undo any single change.
// Everything is shown as plain text. Nothing is stored on a server.
export default function ReplyLoop({ trail, onReply, onToggle, busy, error }) {
  const [text, setText] = useState('');
  const empty = text.trim().length === 0;

  async function submit() {
    const ok = await onReply(text);
    if (ok) setText('');
  }

  return (
    <section className="rounded-lg border border-stone-300 bg-white p-5" aria-labelledby="reply-title">
      <h2 id="reply-title" className="text-lg font-semibold text-slate-900">Paste the client's reply</h2>
      <p className="mt-1 text-sm text-stone-600">
        A decision changes only when the reply gives words for it. Anything the reply does not mention stays as it is.
      </p>

      <label htmlFor="reply" className="mt-3 block text-sm font-medium text-slate-900">Client reply</label>
      <textarea
        id="reply"
        rows={4}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="mt-1 w-full rounded border border-stone-300 p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-700"
      />
      <button
        type="button"
        disabled={busy || empty}
        onClick={submit}
        className="mt-2 rounded bg-orange-700 px-4 py-2 font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? 'Reading the reply...' : 'Update from reply'}
      </button>

      {error && <p role="alert" className="mt-3 rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}

      {trail.length > 0 && (
        <div className="mt-4">
          <h3 className="text-sm font-semibold text-slate-900">Audit trail</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {trail.map((t, i) => (
              <li key={`${t.text}-${i}`} className={`flex flex-wrap items-center gap-2 ${t.kind === 'risk' ? 'font-semibold text-slate-900' : 'text-slate-900'}`}>
                <span className={t.undone ? 'text-stone-500 line-through' : ''}>{t.text}</span>
                {t.kind === 'change' && t.quote && !t.undone && <span className="text-stone-500">(<q>{t.quote}</q>)</span>}
                {t.kind === 'change' && (
                  <button type="button" aria-label={`${t.undone ? 'Redo' : 'Undo'}: ${t.text}`} onClick={() => onToggle(t.changeId)} className="text-xs text-orange-800 underline">
                    {t.undone ? 'Redo' : 'Undo'}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
