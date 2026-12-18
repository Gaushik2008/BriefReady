import { useEffect, useState } from 'react';
import { MAX_INPUT_CHARS } from '../engine/analyse.js';
import { EXAMPLES } from '../examples.js';

export default function RequestInput({ initialText = '', inputRef, onSubmit, busy }) {
  const [text, setText] = useState(initialText);
  useEffect(() => setText(initialText), [initialText]);
  const over = text.length > MAX_INPUT_CHARS;
  const empty = text.trim().length === 0;

  return (
    <section aria-labelledby="paste-title" className="request-form">
      <div className="request-label">
        <h2 id="paste-title"><label htmlFor="request">Client request</label></h2>
        <span id="count" className={`text-sm ${over ? 'font-semibold text-red-700' : 'text-slate-600'}`}>
          {over ? 'Over the limit: ' : ''}{text.length} / {MAX_INPUT_CHARS}
        </span>
      </div>
      <div className="writing-area">
      <textarea
        id="request"
        ref={inputRef}
        value={text}
        readOnly={busy}
        onChange={(e) => setText(e.target.value)}
        rows={6}
        placeholder={'Paste the client’s message here…'}
        className="w-full text-base leading-relaxed text-ink"
        aria-describedby="count privacy"
        aria-invalid={over || undefined}
      />
        <div className="submit-row">
          <span>No quote, no guess.</span>
        <button
          type="button"
          disabled={busy || empty || over}
          onClick={() => onSubmit(text)}
          className="rounded bg-accent px-4 py-2 font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? 'Reading request…' : 'Analyze request'}
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2 10h15m-6-6 6 6-6 6" /></svg>
        </button>
        </div>
      </div>
      <div className="sample-links">
        <span className="text-slate-600">Examples</span>
        {EXAMPLES.map((ex) => (
          <button key={ex.label} type="button" disabled={busy} onClick={() => {
            if (!text.trim() || EXAMPLES.some((example) => example.text === text) || window.confirm('Replace the text with this example?')) {
              setText(ex.text);
              inputRef.current?.focus();
            }
          }} className="sample-link">
            {ex.label}
          </button>
        ))}
      </div>
      <p id="privacy">
        Remove private details before sending. Our AI provider analyzes your request. If unavailable, BriefReady labels the local analysis. Saved projects stay on this device until deleted.
      </p>
    </section>
  );
}
