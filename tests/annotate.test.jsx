import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { annotateRequest } from '../src/engine/annotate.js';
import AnnotatedRequest from '../src/components/AnnotatedRequest.jsx';
import RiskMeter from '../src/components/RiskMeter.jsx';
import { labelRequest } from '../src/engine/labeller.js';

const text = 'We need an online store for our bakery, launch by 15 March, budget \u20B950,000.';
const { rows, counts, risk } = labelRequest(text, [
  { decision: 'type', status: 'confirmed', quote: 'online store', source: 'llm' },
  { decision: 'audience', status: 'unclear', quote: 'our bakery', source: 'llm' },
]);

describe('annotateRequest', () => {
  it('marks stated and vague phrases in place and rejoins to the original text', () => {
    const segs = annotateRequest(text, rows);
    expect(segs.map((s) => s.text).join('')).toBe(text);
    expect(segs.find((s) => s.text === 'online store').status).toBe('confirmed');
    expect(segs.find((s) => s.text === 'our bakery').status).toBe('unclear');
    expect(segs.find((s) => s.text === 'launch by 15 March').status).toBe('confirmed');
  });
  it('Confirmed wins an overlap with Unclear', () => {
    const r = [
      { id: 'type', status: 'confirmed', quote: 'online store' },
      { id: 'scope', status: 'unclear', quote: 'an online store' },
    ];
    const segs = annotateRequest('We need an online store.', r);
    expect(segs.find((s) => s.status === 'confirmed').text).toBe('online store');
    expect(segs.map((s) => s.text).join('')).toBe('We need an online store.');
  });
  it('handles split quotes, missing rows and quotes that are not found verbatim', () => {
    const r = [
      { id: 'deadline', status: 'confirmed', quote: 'launch \u2026 15 March' },
      { id: 'style', status: 'unclear', quote: 'modern' }, // not in text: skipped
      { id: 'scope', status: 'missing', quote: null },
    ];
    const segs = annotateRequest(text, r);
    expect(segs.filter((s) => s.status).map((s) => s.text)).toEqual(['launch', '15 March']);
  });
});

describe('AnnotatedRequest and RiskMeter', () => {
  it('shows the client sentence, status words for screen readers, and blanks for what was not said', () => {
    const out = renderToStaticMarkup(<AnnotatedRequest text={text} rows={rows} />);
    expect(out).toContain('online store');
    expect(out).toContain('(stated)');
    expect(out).toContain('(vague)');
    expect(out).toContain('not stated');
    expect(out).toContain('Scope');
  });
  it('shows the score, band, advice and the plain-language summary', () => {
    const out = renderToStaticMarkup(<RiskMeter counts={counts} risk={risk} />);
    expect(out).toContain(`Risk score ${risk.score} / 100, ${risk.band}`);
    expect(out).toContain('of 7');
    expect(out).toContain('ask first');
  });
});
