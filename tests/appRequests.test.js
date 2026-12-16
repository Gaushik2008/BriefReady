import { describe, it, expect } from 'vitest';
import { analyseFast } from '../src/engine/analyse.js';

const row = (r, id) => r.rows.find((x) => x.id === id);

describe('plain app and game requests', () => {
  it('confirms "app" as the type and flags a named theme as Unclear style', () => {
    const r = analyseFast('create a minecraft themed app');
    expect(row(r, 'type')).toMatchObject({ status: 'confirmed', quote: 'app' });
    expect(row(r, 'style')).toMatchObject({ status: 'unclear', quote: 'minecraft themed' });
    expect(row(r, 'budget').status).toBe('missing');
    expect(row(r, 'scope').status).toBe('missing');
  });
  it('confirms "game" and invents nothing else', () => {
    const r = analyseFast('build a game');
    expect(row(r, 'type')).toMatchObject({ status: 'confirmed', quote: 'game' });
    expect(row(r, 'style').status).toBe('missing');
  });
  it('accepts a misspelt currency word as a budget quote', () => {
    const r = analyseFast('Build a website in 3 days for 2000 ruppees');
    expect(row(r, 'budget')).toMatchObject({ status: 'confirmed', quote: '2000 ruppees' });
  });
});
