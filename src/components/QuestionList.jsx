import { useState } from 'react';
import { formatQuestions } from '../engine/questions.js';

const PILL = {
  P1: 'bg-red-700 text-white',
  P2: 'bg-yellow-300 text-ink',
  P3: 'bg-slate-600 text-white',
};

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// Prioritised client questions with one-click copy (all, or P1 only). Nothing is sent automatically.
export default function QuestionList({ questions }) {
  const [note, setNote] = useState('');
  const hasP1 = questions.some((q) => q.priority === 'P1');

  async function copy(opts, what) {
    const ok = await copyText(formatQuestions(questions, opts));
    setNote(ok ? `Copied ${what}.` : 'Copy was blocked by the browser. Select the questions and copy them by hand.');
  }

  return (
    <section className="panel" aria-labelledby="questions-title">
      <h2 id="questions-title" className="text-lg font-semibold text-ink">Questions to send the client</h2>

      {questions.length === 0 ? (
        <p className="mt-3 text-sm text-slate-600">Every decision is confirmed. No questions needed.</p>
      ) : (
        <>
          <ol className="mt-4 divide-y divide-slate-100">
            {questions.map((q) => (
              <li key={q.id} className="flex items-start justify-between gap-4 py-4">
                <div>
                  <p className="text-ink">
                    <strong>{q.label}:</strong> {q.text}
                  </p>
                  {q.why && <p className="mt-0.5 text-sm text-slate-600">Why it matters: {q.why}</p>}
                </div>
                {q.priority && (
                  <span className={`shrink-0 rounded px-2 py-0.5 text-xs font-bold ${PILL[q.priority]}`}>{q.priority}</span>
                )}
              </li>
            ))}
          </ol>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => copy({}, 'all questions')} className="rounded bg-accent px-3 py-1.5 text-sm font-medium text-white">
              Copy all
            </button>
            <button
              type="button"
              disabled={!hasP1}
              onClick={() => copy({ onlyP1: true }, 'the P1 questions')}
              className="rounded border border-accent px-3 py-1.5 text-sm font-medium text-accent disabled:opacity-50"
            >
              Copy P1 only
            </button>
            <span role="status" className="text-sm text-slate-600">{note}</span>
          </div>
          <p className="mt-3 text-xs text-slate-600">
            P1 changes price or timeline. P2 changes the content plan. P3 refines the design.
          </p>
        </>
      )}
    </section>
  );
}
