import { useState } from 'react';
import { MAX_INPUT_CHARS } from '../engine/analyse.js';
import { EXAMPLES } from '../examples.js';

export default function RequestInput({ onSubmit, busy }) {
  const [text, setText] = useState('');
  const over = text.length > MAX_INPUT_CHARS;
  const empty = text.trim().length === 0;

  return (
    <section aria-labelledby="paste-title" className="panel">
      <h2 id="paste-title" className="text-lg font-semibold text-ink">Paste the client's request</h2>
      <p className="mt-1 text-sm text-slate-600">Email, WhatsApp, form or call notes. A line or two is enough.</p>

      <p role="note" className="mt-3 rounded border border-yellow-400 bg-yellow-50 px-3 py-2 text-sm text-yellow-900">
        Do not paste passwords, keys or personal data. Nothing is stored. The text stays in your browser unless you choose Refine with AI, which sends it to an AI service.
      </p>

      <label htmlFor="request" className="mt-4 block text-sm font-medium text-ink">Client request</label>
      <textarea
        id="request"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={5}
        placeholder={'e.g. "Build a modern website quickly."'}
        className="mt-1 w-full rounded border border-slate-400 bg-white p-3 font-serif text-xl leading-relaxed text-ink focus:outline-none focus:ring-2 focus:ring-accent"
        aria-describedby="count"
      />
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-slate-600">Or try one:</span>
        {EXAMPLES.map((ex) => (
          <button key={ex.label} type="button" onClick={() => setText(ex.text)} className="rounded border border-slate-400 bg-white px-2.5 py-1 text-ink hover:border-accent">
            {ex.label}
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span id="count" className={`text-sm ${over ? 'font-semibold text-red-700' : 'text-slate-600'}`}>
          {text.length} / {MAX_INPUT_CHARS}
        </span>
        <button
          type="button"
          disabled={busy || empty || over}
          onClick={() => onSubmit(text)}
          className="rounded bg-accent px-4 py-2 font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? 'Reading the request...' : 'Check this request'}
        </button>
      </div>
    </section>
  );
}
