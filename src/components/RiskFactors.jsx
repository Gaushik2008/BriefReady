import { useState } from 'react';
import { METHODOLOGY } from '../engine/evidence.js';

const LEVEL = {
  High: { cls: 'bg-bad/10 text-bad ring-bad/30', dot: 'bg-bad' },
  Medium: { cls: 'bg-warn/10 text-warn ring-warn/30', dot: 'bg-warn' },
  Low: { cls: 'bg-slate-100 text-slate-700 ring-slate-300', dot: 'bg-slate-500' },
};
const SHOWN = 3;

// What is pulling the score up, biggest first. The next step leads; the reason is one click away.
export default function RiskFactors({ factors }) {
  const [all, setAll] = useState(false);
  const list = all ? factors : factors.slice(0, SHOWN);
  const hidden = factors.length - list.length;

  return (
    <section className="panel" aria-labelledby="factors-title">
      <h2 id="factors-title" className="text-xl font-semibold text-ink">Why this score</h2>
      <p className="mt-1 text-slate-600">What is still open, biggest first.</p>

      {factors.length === 0 ? (
        <p className="mt-4 text-slate-600">No open risk factors: every decision is confirmed.</p>
      ) : (
        <ol className="mt-4 divide-y divide-slate-100">
          {list.map((f) => (
            <li key={f.id} className="flex gap-4 py-4">
              <span className={`mt-0.5 h-fit shrink-0 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${LEVEL[f.level].cls}`}>{f.level}</span>
              <div className="min-w-0">
                <p className="font-semibold text-ink">
                  {f.label} <span className="font-normal text-slate-500">· {f.status}</span>
                </p>
                <p className="mt-1 text-ink">{f.reduce}</p>
                <details className="mt-2">
                  <summary className="cursor-pointer text-sm font-medium text-accent">Why it matters</summary>
                  <p className="mt-1 text-sm text-slate-600">{f.reason}</p>
                </details>
              </div>
            </li>
          ))}
        </ol>
      )}

      {factors.length > SHOWN && (
        <button type="button" onClick={() => setAll((v) => !v)} aria-expanded={all} className="mt-2 text-sm font-medium text-accent underline">
          {all ? 'Show fewer' : `Show ${hidden} more`}
        </button>
      )}

      <details className="mt-5 border-t border-slate-100 pt-4 text-sm">
        <summary className="cursor-pointer font-medium text-ink">How the score is calculated</summary>
        <p className="mt-2 text-slate-600">{METHODOLOGY}</p>
      </details>
    </section>
  );
}
