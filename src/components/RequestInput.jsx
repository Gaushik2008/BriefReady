import { useEffect, useState } from 'react';
import { MAX_INPUT_CHARS } from '../engine/analyse.js';
import { EXAMPLES } from '../examples.js';

export default function RequestInput({ initialText = '', inputRef, onSubmit, busy }) {
  const [text, setText] = useState(initialText);
  useEffect(() => setText(initialText), [initialText]);
  const over = text.length > MAX_INPUT_CHARS;
  const empty = text.trim().length === 0;

  return (
    <section aria-labelledby="paste-title" className="panel">
      <h2 id="paste-title" className="text-lg font-semibold text-ink">Paste the client's request</h2>
      <p className="mt-1 text-sm text-slate-600">Email, WhatsApp, form or call notes. A line or two is enough.</p>

      <label htmlFor="request" className="mt-4 block text-sm font-medium text-ink">Client request</label>
      <textarea
        id="request"
        ref={inputRef}
        value={text}
        readOnly={busy}
        onChange={(e) => setText(e.target.value)}
        rows={5}
        placeholder={'e.g. "Build a modern website quickly."'}
        className="mt-1 w-full rounded-lg border border-slate-400 bg-white p-3 text-base leading-relaxed text-ink focus:outline-none focus:ring-2 focus:ring-accent"
        aria-describedby="count privacy"
        aria-invalid={over || undefined}
      />
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-slate-600">Or try one:</span>
        {EXAMPLES.map((ex) => (
          <button key={ex.label} type="button" disabled={busy} onClick={() => {
            if (!text.trim() || EXAMPLES.some((example) => example.text === text) || window.confirm('Replace the text with this example?')) {
              setText(ex.text);
              inputRef.current?.focus();
            }
          }} className="subtle-button">
            {ex.label}
          </button>
        ))}
      </div>
      <p id="privacy" className="mt-4 text-sm text-slate-600">
        No quote, no guess. The request is sent to our AI extraction provider for analysis; if AI is unavailable, a clearly labelled local analysis runs in your browser instead. Saved projects stay on this device until deleted. Remove passwords and private details before sending.
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <span id="count" className={`text-sm ${over ? 'font-semibold text-red-700' : 'text-slate-600'}`}>
          {over ? 'Over the limit: ' : ''}{text.length} / {MAX_INPUT_CHARS}
        </span>
        <button
          type="button"
          disabled={busy || empty || over}
          onClick={() => onSubmit(text)}
          className="rounded bg-accent px-4 py-2 font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? 'Reading request…' : 'Analyze request'}
        </button>
      </div>
    </section>
  );
}
