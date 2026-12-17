import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import RiskFactors from '../src/components/RiskFactors.jsx';
import { riskFactors } from '../src/engine/evidence.js';
import { labelRequest } from '../src/engine/labeller.js';
import { coverTopics } from '../src/engine/projectTypes.js';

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
  it('lists open project-specific P1 gaps without adding them to the score', () => {
    const out = renderToStaticMarkup(<RiskFactors factors={riskFactors(rows)} topics={coverTopics('Build a 3D game.', 'game')} />);
    expect(out).toContain('Project-specific gaps');
    expect(out).toContain('Genre');
    expect(out).toContain('Target platforms');
    expect(out).not.toContain('Hosting and domain');
    expect(out).toContain('do not change the score');
  });
});
