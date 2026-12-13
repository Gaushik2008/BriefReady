import { useRef } from 'react';

// Accessible tabs: roving tabindex, arrow / Home / End keys, panels referenced by id.
export default function Tabs({ tabs, active, onChange, label }) {
  const refs = useRef({});
  function onKeyDown(e, i) {
    const last = tabs.length - 1;
    const next = { ArrowRight: i === last ? 0 : i + 1, ArrowLeft: i === 0 ? last : i - 1, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    onChange(tabs[next].id);
    refs.current[tabs[next].id]?.focus();
  }
  return (
    <div role="tablist" aria-label={label} className="no-print flex flex-wrap gap-x-1 gap-y-0.5 border-b border-slate-200">
      {tabs.map((t, i) => {
        const on = t.id === active;
        return (
          <button
            key={t.id}
            ref={(el) => (refs.current[t.id] = el)}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={on}
            aria-controls={`panel-${t.id}`}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(t.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={`-mb-px shrink-0 border-b-2 px-2.5 py-3 text-sm font-semibold sm:px-4 sm:text-base ${on ? 'border-accent text-ink' : 'border-transparent text-slate-600 hover:bg-slate-100 hover:text-ink'}`}
          >
            {t.label}
            {t.badge != null && t.badge !== '' && (
              <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-bold ${on ? 'bg-accent text-white' : 'bg-slate-200 text-ink'}`}>{t.badge}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
