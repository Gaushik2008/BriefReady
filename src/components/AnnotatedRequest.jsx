import { annotateRequest } from '../engine/annotate.js';

const MARK = {
  confirmed: 'bg-transparent text-inherit underline decoration-ok decoration-2 underline-offset-4',
  unclear: 'bg-yellow-200 text-inherit underline decoration-wavy decoration-yellow-700 decoration-2 underline-offset-4',
};
const WORD = { confirmed: 'stated', unclear: 'vague' };

// The client's own sentence, with what they stated underlined and what is vague marked,
// and the decisions they never mentioned shown as blanks. Nothing is filled in.
export default function AnnotatedRequest({ text, rows, showBlanks = true }) {
  const segments = annotateRequest(text, rows);
  const blanks = showBlanks ? rows.filter((r) => r.status === 'missing') : [];

  return (
    <section className="panel" aria-labelledby="said-title">
      <h2 id="said-title" className="font-serif text-xl font-bold text-ink">What the client actually said</h2>
      <blockquote className="mt-3 whitespace-pre-line font-serif text-2xl leading-relaxed text-ink">
        {segments.map((s, i) =>
          s.status ? (
            <mark key={i} className={MARK[s.status]}>
              {s.text}
              <span className="sr-only"> ({WORD[s.status]})</span>
            </mark>
          ) : (
            <span key={i}>{s.text}</span>
          ),
        )}
      </blockquote>

      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
        <span><span className="underline decoration-ok decoration-2 underline-offset-4">Underlined</span> stated</span>
        <span><span className="bg-yellow-200 underline decoration-wavy decoration-yellow-700 decoration-2 underline-offset-4">Wavy</span> vague</span>
        {showBlanks && <span><span className="border-b border-dashed border-slate-500 px-3" aria-hidden="true" /> not said</span>}
      </p>

      {blanks.length > 0 && (
        <ul className="mt-4 space-y-1.5" aria-label="Not said by the client">
          {blanks.map((r) => (
            <li key={r.id} className="flex items-baseline gap-3 text-ink">
              <span className="w-44 shrink-0 text-sm font-semibold">{r.label}</span>
              <span className="min-w-[120px] flex-1 border-b border-dashed border-slate-400" aria-hidden="true" />
              <span className="text-sm italic text-slate-600">not stated</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
