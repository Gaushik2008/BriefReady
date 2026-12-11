import { METHODOLOGY } from '../engine/evidence.js';

const LEVEL_CLS = { High: 'bg-red-700 text-white', Medium: 'bg-accent text-white', Low: 'bg-stone-600 text-white' };

// Why the score is what it is: readiness, each open factor with its reason and the way to reduce it, and the method.
export default function RiskFactors({ factors, readiness }) {
  return (
    <section className="panel" aria-labelledby="factors-title">
      <h2 id="factors-title" className="text-lg font-semibold text-ink">Why this score</h2>

      <div className="mt-3">
        <p className="text-sm text-ink">
          <strong>Brief readiness: {readiness.percent}%</strong> ({readiness.level})
        </p>
        <div
          className="mt-1 h-2 overflow-hidden rounded-sm bg-stone-200"
          role="progressbar"
          aria-label="Brief readiness"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={readiness.percent}
        >
          <div className="h-full bg-ok" style={{ width: `${readiness.percent}%` }} />
        </div>
        <p className="mt-1 text-xs text-stone-600">
          Share of the seven decisions pinned down (Unclear counts half). It is only "ready to quote" when Deadline, Scope and Budget are all Confirmed
          {readiness.blockers.length > 0 && <>; still blocking: {readiness.blockers.join(', ')}</>}.
        </p>
      </div>

      {factors.length === 0 ? (
        <p className="mt-3 text-sm text-stone-600">No open risk factors: every decision is confirmed.</p>
      ) : (
        <ol className="mt-4 space-y-3">
          {factors.map((f) => (
            <li key={f.id} className="text-sm">
              <p className="text-ink">
                <span className={`mr-2 rounded px-2 py-0.5 text-xs font-bold ${LEVEL_CLS[f.level]}`}>{f.level}</span>
                <strong>{f.label}</strong> ({f.status})
              </p>
              <p className="mt-0.5 text-stone-700">{f.reason}</p>
              <p className="mt-0.5 text-ink">To reduce it: {f.reduce}</p>
            </li>
          ))}
        </ol>
      )}

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-medium text-ink">How the score is calculated</summary>
        <p className="mt-2 text-stone-700">{METHODOLOGY}</p>
      </details>
    </section>
  );
}
