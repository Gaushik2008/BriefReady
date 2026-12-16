import { useState, useEffect } from 'react';

// Dev-only toggle for Demo / Worst case / Empty / One / Huge datasets
// Mounted at the bottom-center of the viewport, out of the component's way.
export default function WorstCaseToggle({ children }) {
  const [mode, setMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('data') || 'demo';
    }
    return 'demo';
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('data', mode);
    window.history.replaceState({}, '', `${window.location.pathname}?${params.toString()}`);
  }, [mode]);

  if (process.env.NODE_ENV === 'production') {
    return children('demo');
  }

  return (
    <>
      {children(mode)}
      <div
        style={{
          position: 'fixed',
          bottom: 16,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 9999,
          display: 'flex',
          gap: 4,
          background: 'rgba(15, 23, 42, 0.9)',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(148, 163, 184, 0.3)',
          borderRadius: 8,
          padding: 4,
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontSize: 12,
        }}
        role="group"
        aria-label="Test data mode"
      >
        {['demo', 'worst', 'empty', 'one', 'huge'].map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            style={{
              padding: '6px 12px',
              border: 'none',
              background: mode === m ? '#22d3ee' : 'transparent',
              color: mode === m ? '#0f172a' : '#e2e8f0',
              borderRadius: 6,
              cursor: 'pointer',
              fontWeight: mode === m ? 700 : 500,
              transition: 'all 150ms ease',
              whiteSpace: 'nowrap',
            }}
            aria-pressed={mode === m}
          >
            {m.charAt(0).toUpperCase() + m.slice(1)}
          </button>
        ))}
      </div>
    </>
  );
}