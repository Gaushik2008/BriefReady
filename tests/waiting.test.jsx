import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import WaitingAnalysis from '../src/components/WaitingAnalysis.jsx';

describe('WaitingAnalysis', () => {
  const out = renderToStaticMarkup(<WaitingAnalysis text="Build a 3D game." onCancel={() => {}} />);
  it('shows an Analysing heading and a Waiting label for every decision', () => {
    expect(out).toContain('Analysing request');
    expect((out.match(/>Waiting</g) ?? []).length).toBe(7);
    expect(out).toContain('role="status"');
  });
  it('does not show Missing labels, a risk score or a readiness percentage while waiting', () => {
    expect(out).not.toContain('>Missing<');
    expect(out).not.toContain('risk');
    expect(out).not.toContain('% pinned down');
    expect(out).not.toContain('Confirmed');
  });
  it('offers a cancel action and shows the request being analysed', () => {
    expect(out).toContain('Cancel analysis');
    expect(out).toContain('Build a 3D game.');
  });
});
