const TONE = { Low: 'text-ok', Medium: 'text-warn', High: 'text-bad' };

// The answer in one line, always in view: can I quote this, is it ready, what is still open.
export default function SummaryStrip({ risk, counts, readiness }) {
  return (
    <div role="region" aria-label="Summary" className="no-print border-b border-slate-200 py-4">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
        <p className="flex items-baseline gap-2 flex-wrap">
          <span className={`font-serif text-3xl sm:text-4xl font-bold leading-none ${TONE[risk.band]} whitespace-nowrap tabular-nums`}>{risk.score}<span className="text-sm font-normal text-slate-600"> / 100</span></span>
          <span className="text-sm text-ink">
            <strong className={TONE[risk.band]}>{risk.band} risk</strong>
            <span className="block text-slate-600">{risk.advice}</span>
          </span>
        </p>
        <p className="text-sm text-ink">
          <strong>{readiness.verdict}</strong>
          <span className="block text-slate-600">{readiness.percent}% pinned down</span>
        </p>
        <p className="text-sm text-ink tabular-nums" aria-label={`${counts.confirmed} confirmed, ${counts.unclear} unclear, ${counts.missing} missing`}>
          <span className="font-semibold text-ok">{counts.confirmed}</span> confirmed
          <span className="mx-2 text-slate-400" aria-hidden="true">/</span>
          <span className="font-semibold text-warn">{counts.unclear}</span> unclear
          <span className="mx-2 text-slate-400" aria-hidden="true">/</span>
          <span className="font-semibold text-bad">{counts.missing}</span> missing
        </p>
      </div>
    </div>
  );
}
