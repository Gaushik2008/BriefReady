const TONE = { Low: 'text-ok', Medium: 'text-warn', High: 'text-bad' };

export default function SummaryStrip({ risk, counts, readiness }) {
  return (
    <div role="region" aria-label="Summary" className="no-print brief-summary">
      <div>
        <h2>Risk of quoting now</h2>
        <strong className={TONE[risk.band]}>{risk.score}/100 · {risk.band} risk</strong>
        <p>{risk.advice}</p>
      </div>
      <div>
        <h2>Ready to start?</h2>
        <strong>{readiness.verdict}</strong>
        <p>{readiness.percent}% pinned down</p>
      </div>
      <div>
        <h2>Client decisions</h2>
        <strong>{counts.unclear + counts.missing} of {counts.confirmed + counts.unclear + counts.missing} still open</strong>
        <p>{counts.confirmed} confirmed, {counts.unclear} unclear, {counts.missing} missing</p>
      </div>
    </div>
  );
}
