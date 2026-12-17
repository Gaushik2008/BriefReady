const BAND_TONE = {
  Low: { text: 'text-ok', zone: 'Ready to quote' },
  Medium: { text: 'text-warn', zone: 'Ask first' },
  High: { text: 'text-bad', zone: 'Do not quote yet' },
};

// One reading: the score, where it sits on the Low / Medium / High scale, and what to do.
export default function RiskMeter({ counts, risk }) {
  const tone = BAND_TONE[risk.band];
  return (
    <section className="panel" aria-labelledby="risk-title" aria-live="polite">
      <h2 id="risk-title" className="font-serif text-xl font-bold text-ink">Safe to quote?</h2>
      <p className={`mt-2 font-serif text-4xl sm:text-5xl lg:text-6xl font-bold leading-none ${tone.text} whitespace-nowrap tabular-nums`}>
        {risk.score}
        <span className="ml-2 text-lg font-normal text-slate-600">out of 100</span>
      </p>
      <p className="mt-2 text-lg text-ink">
        <strong className={tone.text}>{risk.band}:</strong> {risk.advice.toLowerCase()}.
      </p>

      <div className="relative mt-5" aria-hidden="true">
        <div className="flex h-3 overflow-hidden rounded-sm">
          <div className="bg-ok" style={{ flex: 31 }} />
          <div className="bg-yellow-400" style={{ flex: 30 }} />
          <div className="bg-bad" style={{ flex: 40 }} />
        </div>
        <div
          className="absolute -top-1.5 h-6 w-1 -translate-x-1/2 rounded-sm bg-ink transition-[left] duration-500 ease-out"
          style={{ left: `${Math.min(100, Math.max(0, risk.score))}%` }}
        />
      </div>
      <p className="mt-2 flex justify-between text-xs text-slate-600" aria-hidden="true">
        <span>Low 0 to 30</span>
        <span>Medium 31 to 60</span>
        <span>High 61 to 100</span>
      </p>

      <p className="mt-4 text-sm text-ink tabular-nums">
        <strong>{counts.unclear + counts.missing} of 7</strong> decisions are unclear or missing: {counts.confirmed} confirmed,{' '}
        {counts.unclear} unclear, {counts.missing} missing.
      </p>
      <p className="mt-1 text-sm text-slate-600">Risk score {risk.score} / 100, {risk.band}. The score advises; you decide.</p>
    </section>
  );
}
