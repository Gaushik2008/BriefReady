const BADGE = {
  confirmed: { text: 'Confirmed', cls: 'bg-green-700 text-white' },
  unclear: { text: 'Unclear', cls: 'bg-accent text-white' },
  missing: { text: 'Missing', cls: 'bg-red-700 text-white' },
};

// Project-type checklist: topics that matter for this kind of project, each grounded in the client's words.
// The type is detected from a phrase the client actually wrote; nothing is assumed beyond that.
export default function ProjectChecklist({ type, topics }) {
  return (
    <section className="panel" aria-labelledby="type-title">
      <h2 id="type-title" className="text-lg font-semibold text-ink">Project-specific checklist</h2>
      {!type ? (
        <p className="mt-2 text-sm text-stone-600">
          No specific project type was recognised in the request, so only the seven core decisions apply. Say what is being built
          (for example "online store" or "portfolio website") to get a tailored checklist.
        </p>
      ) : (
        <>
          <p className="mt-1 text-sm text-stone-600">
            Detected: <strong className="text-ink">{type.label}</strong> (from <q>{type.quote}</q>). These topics matter for this kind
            of project. They are listed separately and do not change the risk score.
          </p>
          <ul className="mt-3 divide-y divide-stone-200">
            {topics.map((t) => (
              <li key={t.id} className="flex flex-wrap items-start justify-between gap-2 py-2 text-sm">
                <div className="min-w-0">
                  <span className="font-semibold text-ink">{t.label}</span>
                  {t.quote ? (
                    <span className="ml-2 text-ink"><q>{t.quote}</q></span>
                  ) : (
                    <em className="ml-2 text-stone-600">Not mentioned</em>
                  )}
                </div>
                <span className={`rounded px-2 py-0.5 text-xs font-bold uppercase ${BADGE[t.status].cls}`}>{BADGE[t.status].text}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
