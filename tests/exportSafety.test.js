import { expect, it } from 'vitest';
import { buildExport, toMarkdown, toPlainText } from '../src/engine/exportBrief.js';
import { buildClientBrief, toClientMarkdown } from '../src/engine/clientBrief.js';

it('preserves HTML-like evidence as text in both Markdown documents', () => {
  const text = 'Use the literal <template> element.';
  const rows = [{ id: 'scope', label: 'Scope', status: 'confirmed', quote: text }];
  const exportData = buildExport({ request: text, rows, risk: { score: 0, band: 'Low', advice: 'Review' }, brief: [], questions: [], trail: [] });
  const doc = buildClientBrief({ request: text, rows, boundaries: { included: [], excluded: [], needsAgreement: [] } });
  for (const markdown of [toMarkdown(exportData), toClientMarkdown(doc)]) {
    expect(markdown).toContain('&lt;template&gt;');
    expect(markdown).not.toContain('<template>');
  }
  expect(toPlainText(exportData)).toContain(text);
});
