import { useState } from 'react';

// The client-facing brief as a printable page. "Save as PDF" uses the browser's print dialog, which handles
// every currency symbol and font correctly and adds no library. Only this block is printed.
const Q = ({ children }) => <q>{children}</q>;

export default function ClientBrief({ doc, onMarkdown }) {
  const [error, setError] = useState(null);
  function saveMarkdown() {
    setError(null);
    try {
      onMarkdown();
    } catch {
      setError('Could not start the download. Try again or save as PDF.');
    }
  }
  const List = ({ items, empty, render }) => (items.length ? <ul className="list-disc pl-5">{items.map(render)}</ul> : <p className="italic text-slate-600">{empty}</p>);
  return (
    <section className="panel" aria-labelledby="client-brief-title">
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="client-brief-title" className="text-lg font-semibold text-ink">Client-ready brief</h2>
          <p className="mt-1 text-sm text-slate-600">The version you can send. Every line quotes the client or says "To be confirmed".</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => window.print()} className="rounded bg-accent px-3 py-1.5 text-sm font-medium text-white">Save as PDF</button>
          <button type="button" onClick={saveMarkdown} className="rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-ink">Download client Markdown</button>
        </div>
      </div>
      {error && <p role="alert" className="no-print mt-3 text-sm text-red-800">{error}</p>}

      <article id="client-brief" className="mt-4 space-y-4 rounded border border-slate-200 bg-white p-6 text-ink">
        <header>
          <p className="font-serif text-3xl font-bold">{doc.title}</p>
          <p className="text-sm text-slate-600">{doc.generatedAt && `Date: ${doc.generatedAt}`}{doc.preparedBy && ` · Prepared by: ${doc.preparedBy}`}</p>
        </header>
        <div><h3 className="font-bold">1. Project overview</h3><blockquote className="whitespace-pre-line border-l-4 border-slate-200 pl-3 font-serif">{doc.overview.request}</blockquote><p><strong>Project type:</strong> {doc.overview.type}</p></div>
        <div><h3 className="font-bold">2. Confirmed requirements</h3><List items={doc.confirmed} empty="Nothing confirmed yet." render={(c) => <li key={c.label}><strong>{c.label}:</strong> <Q>{c.quote}</Q></li>} /></div>
        <div><h3 className="font-bold">3. Unclear requirements</h3><List items={doc.unclear} empty="None." render={(u) => <li key={u.label}><strong>{u.label}:</strong> {u.quote ? <>the client said <Q>{u.quote}</Q>. {u.hint ?? "Please clarify what you mean."}</> : 'To be confirmed'}</li>} /></div>
        <div><h3 className="font-bold">4. Missing information</h3><List items={doc.missing} empty="None." render={(m) => <li key={m}>{m}: not stated</li>} /></div>
        <div><h3 className="font-bold">5. Included scope</h3><List items={doc.included} empty="To be confirmed" render={(i, n) => <li key={`${i.label}-${n}`}>{i.label}: <Q>{i.quote}</Q></li>} /></div>
        <div><h3 className="font-bold">6. Excluded scope</h3><List items={doc.excluded} empty="Nothing excluded by the client so far." render={(e) => <li key={e}><Q>{e}</Q></li>} />{(doc.later ?? []).length > 0 && <><p className="mt-2 font-semibold">Deferred to a later phase, not part of this scope:</p><ul className="list-disc pl-5">{doc.later.map((l) => <li key={l}>{l}</li>)}</ul></>}</div>
        <div><h3 className="font-bold">7. Deliverables</h3><List items={doc.deliverables} empty="To be confirmed" render={(x) => <li key={x}><Q>{x}</Q></li>} /></div>
        <div><h3 className="font-bold">8. Timeline</h3><p>{doc.timeline === 'To be confirmed' ? doc.timeline : <Q>{doc.timeline}</Q>}</p></div>
        <div><h3 className="font-bold">9. Budget</h3><p>{doc.budget === 'To be confirmed' ? doc.budget : <Q>{doc.budget}</Q>}</p></div>
        <div><h3 className="font-bold">10. Acceptance criteria (draft)</h3><List items={doc.acceptance} empty="To be confirmed" render={(a) => <li key={a}>{a}</li>} /></div>
        <div><h3 className="font-bold">11. Open decisions</h3><List items={doc.openDecisions} empty="None." render={(o) => <li key={o}>{o}</li>} /></div>
        <div>
          <h3 className="font-bold">12. Client approval</h3>
          <p>{doc.approval}</p>
          <p className="mt-4">Client name:<span className="mt-1 block h-5 w-full max-w-64 border-b border-ink" aria-label="Client name line" /></p>
          <p className="mt-4">Signature:<span className="mt-1 block h-5 w-full max-w-64 border-b border-ink" aria-label="Signature line" /></p>
          <p className="mt-4">Date:<span className="mt-1 block h-5 w-full max-w-48 border-b border-ink" aria-label="Date line" /></p>
        </div>
        <footer className="border-t border-slate-200 pt-2 text-xs text-slate-600">{doc.disclaimer}</footer>
      </article>
    </section>
  );
}
