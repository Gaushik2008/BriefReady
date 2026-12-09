import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import DecisionTable from '../src/components/DecisionTable.jsx';
import { labelRequest } from '../src/engine/labeller.js';

const text = 'We need an online store for our bakery, launch by 15 March, budget \u20B950,000.';
const html = (props) => renderToStaticMarkup(<DecisionTable {...props} />);

describe('DecisionTable', () => {
  const r = labelRequest(text, [{ decision: 'type', status: 'confirmed', quote: 'online store', source: 'llm' }]);

  it('renders all seven decisions with status text, not colour alone', () => {
    const out = html({ rows: r.rows });
    for (const label of ['Type', 'Style', 'Deadline', 'Scope', 'Budget', 'Content and assets', 'Audience and goal']) expect(out).toContain(label);
    expect(out).toContain('Confirmed');
    expect(out).toContain('Missing');
  });
  it('shows the client\'s words and "To be confirmed" for gaps', () => {
    const out = html({ rows: r.rows });
    expect(out).toContain('launch by 15 March');
    expect(out).toContain('To be confirmed');
  });
  it('marks approximate matches and the dropped count', () => {
    const rows = [{ id: 'style', label: 'Style', status: 'unclear', quote: 'modern', match: 'approximate' }];
    expect(html({ rows })).toContain('approximate match');
    expect(html({ rows, droppedCount: 2 })).toContain('2 items dropped');
    expect(html({ rows, droppedCount: 1 })).toContain('1 item dropped');
    expect(html({ rows, droppedCount: 0 })).not.toContain('dropped');
  });
  it('escapes HTML in quotes (plain text only)', () => {
    const rows = [{ id: 'style', label: 'Style', status: 'unclear', quote: '<img src=x onerror=alert(1)>' }];
    const out = html({ rows });
    expect(out).not.toContain('<img');
    expect(out).toContain('&lt;img');
  });
});
