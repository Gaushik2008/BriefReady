import { DECISIONS } from '../engine/checklist.js';

// Shown while the automatic AI analysis is running. Nothing is evaluated yet, so every decision stays
// Waiting: no Missing labels, no risk score, no readiness percentage and no questions until analysis finishes.
export default function WaitingAnalysis({ text, onCancel }) {
  return (
    <section className="panel mt-6" aria-labelledby="waiting-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="waiting-title" className="flex items-center gap-2 text-lg font-semibold text-ink">
            Analysing request
            <span className="inline-block h-3 w-3 animate-pulse rounded-full bg-accent motion-reduce:animate-none" aria-hidden="true" />
          </h2>
          <p role="status" aria-live="polite" className="mt-1 text-sm text-slate-700">
            Analysing the client request with AI. Requirements stay in the waiting state until the analysis finishes.
          </p>
        </div>
        <button type="button" onClick={onCancel} className="min-h-11 shrink-0 rounded border border-slate-400 bg-white px-3 py-2 text-sm font-medium text-ink hover:border-accent">
          Cancel analysis
        </button>
      </div>
      <blockquote className="mt-4 whitespace-pre-wrap rounded border border-slate-200 bg-slate-50 p-3 font-serif text-ink">{text}</blockquote>
      <ul className="mt-4 divide-y divide-slate-100" aria-label="Requirement states while analysing">
        {DECISIONS.map((d) => (
          <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
            <span className="font-semibold text-ink">{d.label}</span>
            <span className="inline-flex items-center gap-2 text-slate-700">
              <span className="inline-block h-2 w-2 rounded-full bg-slate-400" aria-hidden="true" />
              Waiting
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-slate-600">
        Nothing is marked missing before the analysis completes. If AI is unavailable, a clearly labelled local analysis will run instead.
      </p>
    </section>
  );
}
