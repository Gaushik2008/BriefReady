import { useState } from 'react';
import { MAX_INPUT_CHARS } from '../engine/analyse.js';

// Paste the client's reply, see what changed, undo any single change.
// Everything is shown as plain text. Nothing is stored on a server.
export default function ReplyLoop({ trail, onReply, onToggle, onResolve = () => {}, busy, error, notice }) {
  const [text, setText] = useState('');
  const empty = text.trim().length === 0;
  const over = text.length > MAX_INPUT_CHARS;

  async function submit() {
    const ok = await onReply(text);
    if (ok) setText('');
  }

  return (
    <section className="panel" aria-labelledby="reply-title">
      <h2 id="reply-title" className="text-lg font-semibold text-ink">Paste the client's reply</h2>
      <p className="mt-1 text-sm text-slate-600">
        A decision changes only when the reply gives words for it. A different value for something already confirmed is never swapped in silently, and new features are flagged as scope growth.
      </p>

      <label htmlFor="reply" className="mt-3 block text-sm font-medium text-ink">Client reply</label>
      <textarea
        id="reply"
        rows={4}
        value={text}
        readOnly={busy}
        aria-describedby="reply-count"
        aria-invalid={over || undefined}
        onChange={(e) => setText(e.target.value)}
        className="mt-1 w-full rounded border border-slate-200 p-3 text-ink focus:outline-none focus:ring-2 focus:ring-accent"
      />
      <p id="reply-count" className={over ? 'text-sm text-red-800' : 'text-sm text-slate-600'}>{over ? 'Over the limit: ' : ''}{text.length} / {MAX_INPUT_CHARS}</p>
      <button
        type="button"
        disabled={busy || empty || over}
        onClick={submit}
        className="mt-2 rounded bg-accent px-4 py-2 font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? 'Reading the reply...' : 'Update from reply'}
      </button>

      {error && <p role="alert" className="mt-3 rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="mt-3 text-sm text-slate-700">{notice}</p>}

      {trail.length > 0 && (
        <div className="mt-4">
          <h3 className="text-sm font-semibold text-ink">Audit trail</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {trail.map((t, i) => (
              <li key={`${t.text}-${i}`} className={`flex flex-wrap items-center gap-2 ${t.kind === 'risk' ? 'font-semibold text-ink' : 'text-ink'}`}>
                {t.kind === 'scope' && <span className="rounded bg-yellow-100 px-1.5 py-0.5 text-xs font-bold text-yellow-900">Scope grows</span>}
                {t.kind === 'future' && <span className="rounded bg-slate-200 px-1.5 py-0.5 text-xs font-bold text-slate-800">Later</span>}
                {t.kind === 'excluded' && <span className="rounded bg-slate-200 px-1.5 py-0.5 text-xs font-bold text-slate-800">Excluded</span>}
                {t.kind === 'conflict' && <span className="rounded bg-red-100 px-1.5 py-0.5 text-xs font-bold text-red-900">Conflict</span>}
                <span className={t.undone ? 'text-slate-600 line-through' : ''}>{t.text}</span>
                {t.kind === 'change' && t.quote && !t.undone && <span className="text-slate-600">(<q>{t.quote}</q>)</span>}
                {t.kind === 'scope' && (
                  <span className="basis-full pl-1 text-slate-600">
                    You were told <q>{t.quote}</q>. {t.why}
                  </span>
                )}
                {(t.kind === 'future' || t.kind === 'excluded') && <span className="text-slate-600">(<q>{t.quote}</q>)</span>}
                {t.kind === 'change' && (
                  <button type="button" disabled={busy} aria-label={`${t.undone ? 'Redo' : 'Undo'}: ${t.text}`} onClick={() => onToggle(t.changeId)} className="text-sm text-accent underline">
                    {t.undone ? 'Redo' : 'Undo'}
                  </button>
                )}
                {t.kind === 'conflict' && !t.resolved && (
                  <>
                    <button type="button" disabled={busy} aria-label={`Use the new value: ${t.text}`} onClick={() => onResolve(t.conflictId, 'accept')} className="text-sm text-accent underline">
                      Use new value
                    </button>
                    <button type="button" disabled={busy} aria-label={`Keep the original value: ${t.text}`} onClick={() => onResolve(t.conflictId, 'keep')} className="text-sm text-accent underline">
                      Keep original
                    </button>
                  </>
                )}
                {t.kind === 'conflict' && t.resolved && <span className="text-xs text-slate-600">({{ accept: 'new value used', keep: 'original kept', superseded: 'superseded by a later change' }[t.resolved]})</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
