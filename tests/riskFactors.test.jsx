import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import RiskFactors from '../src/components/RiskFactors.jsx';
import { riskFactors } from '../src/engine/evidence.js';
import { labelRequest } from '../src/engine/labeller.js';

describe('RiskFactors', () => {
  const rows = labelRequest('Build a modern website quickly.', []).rows;
  const out = renderToStaticMarkup(<RiskFactors factors={riskFactors(rows)} />);
  it('leads with the next step, shows three factors, and offers the rest', () => {
    expect(out).toContain('Why this score');
    expect(out).toContain('Ask for a date');
    expect((out.match(/Why it matters/g) ?? []).length).toBe(3);
    expect(out).toMatch(/Show \d+ more/);
  });
  it('keeps the method one click away', () => {
    expect(out).toContain('How the score is calculated');
    expect(out).toContain('not a measured probability');
  });
  it('has an empty state', () => {
    expect(renderToStaticMarkup(<RiskFactors factors={[]} />)).toContain('every decision is confirmed');
  });
});
