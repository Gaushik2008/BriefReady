import { estimate } from './plan.js';

const presets = { full: 'Full scope', mvp: 'Minimum release', phased: 'Phase one' };
const control = 'block min-h-11 w-full min-w-0 rounded-lg border border-slate-400 bg-white px-2 text-base';
const fields = [
  ['rate', 'Rate', 50],
  ['capacity', 'Hours per person / day', 6],
  ['team', 'Team size', 1],
  ['budget', 'Budget ceiling', 'Unknown'],
  ['deadline', 'Working days available', 'Unknown'],
  ['testing', 'Testing %', 20],
  ['integration', 'Integration %', 15],
  ['contingency', 'Contingency %', 15],
  ['maintenance', 'Maintenance hours', 0],
];

function Summary({ title, result: p }) {
  return (
    <article className="panel space-y-2">
      <h3 className="font-semibold text-accent">{title}</h3>
      <p className="text-xl font-bold">
        {p.currency} {p.cost.join('–')}
      </p>
      <p>
        {p.hours.join('–')} hours · {p.days.join('–')} working days
      </p>
      <p>
        Budget · {p.budgetFit}
        <br />
        Timeline · {p.timelineFit}
      </p>
      <p>
        {p.complexity} complexity · Risk {p.planningRisk}/100
      </p>
      <p className="font-semibold">
        {p.quoteReady ? 'Ready to review' : 'Review required'} · {p.blockers.length} blockers
      </p>
      <p className="text-sm">
        Outside this estimate ·{' '}
        {p.work
          .filter((w) => !w.included)
          .map((w) => w.label)
          .join(', ') || 'None'}
      </p>
    </article>
  );
}

export default function Plan({ rows, loop, settings = {}, setSettings }) {
  const s = settings ?? {};
  const p = estimate(rows, loop, s);
  const patch = (changes) => setSettings({ ...s, ...changes });
  const update = (key, id, value) => patch({ [key]: { ...s[key], [id]: value } });
  function input(key, label, fallback) {
    return (
      <label key={key} className="min-w-0 text-sm">
        {label}
        <input
          type="number"
          min="0"
          step="any"
          className={control}
          value={s[key] ?? ''}
          placeholder={String(fallback)}
          onChange={(e) => patch({ [key]: e.target.value })}
        />
      </label>
    );
  }
  function select(key, label, values, value, onChange) {
    return (
      <label className="min-w-0 text-sm">
        {label}
        <select
          className={control}
          value={value}
          onChange={(e) => (onChange ? onChange(e.target.value) : patch({ [key]: e.target.value }))}
        >
          {Object.entries(values).map(([v, name]) => (
            <option key={v} value={v}>
              {name}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <section className="min-w-0 space-y-5">
      <header className="space-y-2">
        <h2 className="text-2xl font-bold">Quotation readiness</h2>
        <p>
          Planning estimates only. These assumptions never edit client decisions. Review the work list for
          missing deliverables.
        </p>
        <p>
          {7 - p.open.length}/7 confirmed · Brief readiness {p.readiness.percent}% · Brief risk {p.risk}/100
        </p>
        <p>Open decisions · {p.open.join(', ') || 'None'}</p>
        <details>
          <summary className="cursor-pointer py-3">Evidence and outstanding questions</summary>
          {rows.map((r) => (
            <p key={r.id}>
              {r.label || r.id} · {r.strength || r.evidence?.strength || r.status} ·{' '}
              {r.quote || 'No quotation'}
            </p>
          ))}
          {p.open.map((label) => (
            <p key={label}>Can you confirm the {label.toLowerCase()}?</p>
          ))}
        </details>
      </header>
      <div className="grid gap-4 md:grid-cols-2">
        <Summary
          title="Full scope reference"
          result={estimate(rows, loop, { ...s, scenario: 'full', include: {}, budget: '', deadline: '' })}
        />
        <Summary title={'Simulation · ' + (presets[s.scenario] || presets.full)} result={p} />
      </div>
      <div className="panel space-y-4">
        <h3 className="font-bold">Compare delivery options</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {select('scenario', 'Starting scope', presets, s.scenario ?? 'full', (scenario) =>
            patch({ scenario, include: {} }),
          )}
          {select(
            'currency',
            'Currency',
            { USD: 'USD', INR: 'INR', EUR: 'EUR', GBP: 'GBP' },
            p.currency,
            (currency) => patch({ currency, budget: '' }),
          )}
          {select('unit', 'Rate basis', { hour: 'Hourly', day: 'Daily' }, s.unit ?? 'hour')}
          {fields.map(([key, label, fallback]) => input(key, label, p[key] ?? fallback))}
        </div>
        <p className="text-sm">
          Blank fields use the displayed defaults. The reference shares rates and capacity but uses client
          limits. No exchange conversion. Weeks count as five working days. Enter a working-day allowance for
          calendar dates.
        </p>
        <p>
          Client ceiling · {p.client.budget == null ? 'Unknown' : p.client.currency + ' ' + p.client.budget} ·
          Working days {p.client.days ?? 'unknown'}
        </p>
        <button className="subtle-button" onClick={() => patch({ include: {} })}>
          Reset inclusion overrides
        </button>
      </div>
      <div className="panel">
        <h3 className="font-bold">Work and dependencies</h3>
        <p className="my-2 text-sm">
          Minimum release keeps essentials. Phase one follows phase assignments. Manual inclusion overrides
          these filters until reset. Check inferred prerequisites after review.
        </p>
        {p.work.map((w) => (
          <details key={w.id} className="border-t border-slate-200">
            <summary className="cursor-pointer py-4 font-medium">
              {w.label} · {w.included ? w.range.join('–') + ' h' : 'Omitted'} ·{' '}
              {w.kind === 'new' ? 'Mentioned' : w.kind}
            </summary>
            <div className="space-y-3 pb-4">
              {w.history.map((h) => (
                <p key={h.source}>
                  {h.source ? 'Reply ' + h.source : 'Request'} · “{h.quote}” · {h.kind}
                </p>
              ))}
              {w.id !== 'base' && (
                <label className="flex min-h-11 items-center gap-2">
                  <input
                    type="checkbox"
                    checked={w.included}
                    onChange={(e) => update('include', w.id, e.target.checked)}
                  />
                  Include {w.label}
                </label>
              )}
              <div className="grid gap-2 sm:grid-cols-2">
                {input(w.id + 'Low', 'Minimum hours', w.range[0])}
                {input(w.id + 'High', 'Maximum hours', w.range[1])}
                {w.id !== 'base' &&
                  select(
                    'priority',
                    'Priority',
                    { Essential: 'Essential', Standard: 'Standard', Optional: 'Optional' },
                    w.priority,
                    (v) => update('priority', w.id, v),
                  )}
                {w.id !== 'base' &&
                  select('phase', 'Delivery phase', { 1: 'First', 2: 'Second' }, w.phase, (v) =>
                    update('phase', w.id, Number(v)),
                  )}
              </div>
              {w.needs.map((d) => (
                <label key={d} className="flex min-h-11 items-center gap-2">
                  <input
                    type="checkbox"
                    checked={s.reviewed?.[d] === true}
                    onChange={(e) => update('reviewed', d, e.target.checked)}
                  />
                  {w.label} → {d}
                </label>
              ))}
              <details>
                <summary className="cursor-pointer py-3">Additional prerequisites</summary>
                {p.work
                  .filter((other) => other.id !== w.id)
                  .map((other) => {
                    const links = Array.isArray(s.links?.[w.id]) ? s.links[w.id] : [];
                    return (
                      <label key={other.id} className="flex min-h-11 items-center gap-2">
                        <input
                          type="checkbox"
                          checked={links.includes(other.id)}
                          onChange={(e) =>
                            update(
                              'links',
                              w.id,
                              e.target.checked ? [...links, other.id] : links.filter((id) => id !== other.id),
                            )
                          }
                        />
                        {w.label} → {other.label}
                      </label>
                    );
                  })}
              </details>
            </div>
          </details>
        ))}
      </div>
      <div className="panel space-y-2">
        <h3 className="font-bold">Before quoting</h3>
        <p role="status">{p.blockers.join(' · ') || p.readiness.verdict}</p>
        {p.recommendations.map((a) => (
          <p key={a}>{a}</p>
        ))}
        <details>
          <summary className="cursor-pointer py-3">How this estimate works</summary>
          {Object.keys(p.breakdown[0]).map((key) => (
            <p key={key}>
              {key} · {p.breakdown.map((b) => b[key]).join('–')} hours
            </p>
          ))}
          <p>
            Testing applies to development. Integration applies to development with prerequisites. Contingency
            covers the subtotal. Capacity assumes parallel work without delays.
          </p>
          <p>
            Complexity adds {p.contributors.delivery} blocks of up to 16 hours at the upper bound,{' '}
            {p.contributors.dependencies} prerequisites and {p.contributors.uncertainty} open decisions or
            conflicts. Moderate starts at 10 and high at 20. Planning risk adds five points per blocker up to
            100. These heuristics are uncalibrated.
          </p>
        </details>
      </div>
    </section>
  );
}
