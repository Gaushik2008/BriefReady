import { describe, it, expect } from 'vitest';
import { similarity, similarityAtLeast, SIMILARITY_THRESHOLD } from '../src/engine/validator.js';

// The fast bounded edit distance must give the same yes/no answer as the plain one, on every input.
function rng(seed) { let s = seed; return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296); }

describe('similarityAtLeast matches similarity at the threshold', () => {
  const rand = rng(42);
  const word = (n) => Array.from({ length: n }, () => 'abcde '[Math.floor(rand() * 6)]).join('');
  const mutate = (s) => { const a = s.split(''); const k = Math.floor(rand() * 4); for (let i = 0; i < k; i++) { const p = Math.floor(rand() * (a.length + 1)); const op = rand(); if (op < 0.34) a.splice(p, 0, 'x'); else if (op < 0.67) a.splice(p, 1); else if (p < a.length) a[p] = 'y'; } return a.join(''); };

  it('agrees on 3000 random pairs, near and far', () => {
    let mismatches = 0;
    for (let i = 0; i < 3000; i++) {
      const a = word(1 + Math.floor(rand() * 40));
      const b = rand() < 0.6 ? mutate(a) : word(1 + Math.floor(rand() * 40));
      const slow = similarity(a, b) >= SIMILARITY_THRESHOLD;
      const fast = similarityAtLeast(a, b, SIMILARITY_THRESHOLD) >= SIMILARITY_THRESHOLD;
      if (slow !== fast) mismatches++;
    }
    expect(mismatches).toBe(0);
  });
  it('returns the true similarity when it passes, 0 when it does not', () => {
    expect(similarityAtLeast('build a modern website quickly', 'build a modern website quikly', 0.9)).toBeCloseTo(similarity('build a modern website quickly', 'build a modern website quikly'), 10);
    expect(similarityAtLeast('abc', 'xyz', 0.9)).toBe(0);
    expect(similarityAtLeast('', '', 0.9)).toBe(1);
  });
});
