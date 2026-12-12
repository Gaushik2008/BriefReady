import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import Tabs from '../src/components/Tabs.jsx';
import SummaryStrip from '../src/components/SummaryStrip.jsx';
import App from '../src/App.jsx';

describe('Tabs', () => {
  const tabs = [{ id: 'understand', label: 'Understand' }, { id: 'ask', label: 'Ask the client', badge: 5 }, { id: 'brief', label: 'Brief', badge: '40%' }];
  const out = renderToStaticMarkup(<Tabs tabs={tabs} active="ask" onChange={() => {}} label="Workflow" />);
  it('is an accessible tablist with one selected tab and roving tabindex', () => {
    expect(out).toContain('role="tablist"');
    expect((out.match(/role="tab"/g) ?? []).length).toBe(3);
    expect((out.match(/aria-selected="true"/g) ?? []).length).toBe(1);
    expect((out.match(/tabindex="0"/g) ?? []).length).toBe(1);
    expect((out.match(/tabindex="-1"/g) ?? []).length).toBe(2);
    expect(out).toContain('aria-controls="panel-ask"');
  });
  it('shows the badges', () => {
    expect(out).toContain('>5<');
    expect(out).toContain('>40%<');
  });
});

describe('SummaryStrip', () => {
  it('shows the score, band, advice, readiness and counts', () => {
    const out = renderToStaticMarkup(
      <SummaryStrip risk={{ score: 80, band: 'High', advice: 'Do not quote yet' }} counts={{ confirmed: 1, unclear: 2, missing: 4 }} readiness={{ verdict: 'Not ready', percent: 22 }} />,
    );
    expect(out).toContain('80');
    expect(out).toContain('High risk');
    expect(out).toContain('Do not quote yet');
    expect(out).toContain('Not ready');
    expect(out).toContain('22% pinned down');
    expect(out).toContain('1 confirmed, 2 unclear, 4 missing');
  });
});

describe('App landing state', () => {
  const out = renderToStaticMarkup(<App />);
  it('renders without crashing and shows the three-step explainer and the paste box', () => {
    expect(out).toContain('BriefReady');
    expect(out).toContain('Analyze request');
    for (const step of ['Paste', 'Read', 'Ask']) expect(out).toContain(`</span>${step}</h2>`);
    expect(out).toContain('No quote, no guess.');
  });
  it('shows no results chrome before an analysis', () => {
    expect(out).not.toContain('role="tablist"');
    expect(out).not.toContain('aria-label="Summary"');
  });
});

import AnnotatedRequest from '../src/components/AnnotatedRequest.jsx';
import { labelRequest } from '../src/engine/labeller.js';

describe('AnnotatedRequest without the blanks list', () => {
  const text = 'Build a modern website quickly.';
  const { rows } = labelRequest(text, [{ decision: 'style', status: 'unclear', quote: 'modern', source: 'llm' }]);
  it('keeps the marked-up sentence but drops the duplicate list of gaps', () => {
    const slim = renderToStaticMarkup(<AnnotatedRequest text={text} rows={rows} showBlanks={false} />);
    expect(slim).toContain('modern');
    expect(slim).not.toContain('not stated');
    expect(renderToStaticMarkup(<AnnotatedRequest text={text} rows={rows} />)).toContain('not stated');
  });
});
