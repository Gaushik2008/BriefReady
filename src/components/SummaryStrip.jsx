const TONE = { Low: 'text-ok', Medium: 'text-accent', High: 'text-bad' };

// The answer in one line, always in view: can I quote this, is it ready, what is still open.
export default function SummaryStrip({ risk, counts, readiness }) {
  return (
    <div role="region" aria-label="Summary" className="no-print border-b border-stone-300 bg-paper/95 py-3 backdrop-blur md:sticky md:top-0 md:z-20">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
        <p className="flex items-baseline gap-2">
          <span className={`font-serif text-4xl font-bold leading-none ${TONE[risk.band]}`}>{risk.score}</span>
          <span className="text-sm text-ink">
            <strong className={TONE[risk.band]}>{risk.band} risk</strong>
            <span className="block text-stone-600">{risk.advice}</span>
          </span>
        </p>
        <p className="text-sm text-ink">
          <strong>{readiness.verdict}</strong>
          <span className="block text-stone-600">{readiness.percent}% pinned down</span>
        </p>
        <p className="text-sm text-ink" aria-label={`${counts.confirmed} confirmed, ${counts.unclear} unclear, ${counts.missing} missing`}>
          <span className="font-semibold text-ok">{counts.confirmed}</span> confirmed
          <span className="mx-2 text-stone-400" aria-hidden="true">/</span>
          <span className="font-semibold text-accent">{counts.unclear}</span> unclear
          <span className="mx-2 text-stone-400" aria-hidden="true">/</span>
          <span className="font-semibold text-bad">{counts.missing}</span> missing
        </p>
      </div>
    </div>
  );
}
