import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import Readings from '../src/components/Readings.jsx';
import { labelRequest } from '../src/engine/labeller.js';
import { buildReadings } from '../src/engine/readings.js';

const rows = labelRequest('Build a modern website quickly.', [
  { decision: 'type', status: 'confirmed', quote: 'website', source: 'llm' },
  { decision: 'style', status: 'unclear', quote: 'modern', source: 'llm' },
  { decision: 'deadline', status: 'unclear', quote: 'quickly', source: 'llm' },
]).rows;

describe('buildReadings', () => {
  it('covers exactly the six unclear or missing decisions, never confirmed ones', () => {
    const ids = buildReadings(rows).map((r) => r.id);
    expect(ids).toHaveLength(6);
    expect(ids).not.toContain('type');
  });
  it('carries the client quote only for unclear items', () => {
    const r = buildReadings(rows);
    expect(r.find((x) => x.id === 'deadline').said).toBe('quickly');
    expect(r.find((x) => x.id === 'scope').said).toBeNull();
  });
  it('gives a builder and a client reading for each', () => {
    for (const r of buildReadings(rows)) {
      expect(r.builder).toBeTruthy();
      expect(r.client).toBeTruthy();
      expect(r.builder).not.toBe(r.client);
    }
  });
  it('returns nothing when every decision is confirmed', () => {
    expect(buildReadings(rows.map((r) => ({ ...r, status: 'confirmed' })))).toEqual([]);
  });
});

describe('Readings', () => {
  it('labels the table as possible readings, not client statements', () => {
    const out = renderToStaticMarkup(<Readings readings={buildReadings(rows)} />);
    expect(out).toContain('not what the client said');
    expect(out).toContain('Builder could read');
    expect(out).toContain('Client could read');
  });
  it('renders nothing for an empty list', () => {
    expect(renderToStaticMarkup(<Readings readings={[]} />)).toBe('');
  });
});
