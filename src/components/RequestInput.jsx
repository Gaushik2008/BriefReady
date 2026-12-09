import { useState } from 'react';
import { MAX_INPUT_CHARS } from '../engine/analyse.js';

export default function RequestInput({ onSubmit, busy }) {
  const [text, setText] = useState('');
  const over = text.length > MAX_INPUT_CHARS;
  const empty = text.trim().length === 0;

  return (
    <section aria-labelledby="paste-title" className="rounded-lg border border-stone-300 bg-white p-5">
      <h2 id="paste-title" className="text-lg font-semibold text-slate-900">Paste the client's request</h2>
      <p className="mt-1 text-sm text-stone-600">Email, WhatsApp, form or call notes. A line or two is enough.</p>

      <p role="note" className="mt-3 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        Do not paste passwords, keys or personal data. Nothing is stored, but the text is sent to an AI service to read it.
      </p>

      <label htmlFor="request" className="mt-4 block text-sm font-medium text-slate-900">Client request</label>
      <textarea
        id="request"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={6}
        placeholder={'e.g. "Build a modern website quickly."'}
        className="mt-1 w-full rounded border border-stone-300 p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-700"
        aria-describedby="count"
      />
      <div className="mt-2 flex items-center justify-between">
        <span id="count" className={`text-sm ${over ? 'font-semibold text-red-700' : 'text-stone-500'}`}>
          {text.length} / {MAX_INPUT_CHARS}
        </span>
        <button
          type="button"
          disabled={busy || empty || over}
          onClick={() => onSubmit(text)}
          className="rounded bg-orange-700 px-4 py-2 font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? 'Reading the request...' : 'Check this request'}
        </button>
      </div>
    </section>
  );
}
