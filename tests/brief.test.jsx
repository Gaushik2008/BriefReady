import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import BriefEditor from '../src/components/BriefEditor.jsx';
import { labelRequest } from '../src/engine/labeller.js';
import { createBrief, editItem, toggleDone, addManualItem, removeManualItem, restoreItem, updateDraft } from '../src/engine/brief.js';

const text = 'We need an online store for our bakery, launch by 15 March, budget ₹50,000.';
const rows = labelRequest(text, [
  { decision: 'type', status: 'confirmed', quote: 'online store', source: 'llm' },
  { decision: 'scope', status: 'unclear', quote: 'online store', source: 'llm' },
]).rows;

describe('brief (confirmed only)', () => {
  it('contains only confirmed decisions, each with an exact client quote', () => {
    const brief = createBrief(rows);
    expect(brief.map((b) => b.id).sort()).toEqual(['budget', 'deadline', 'type']);
    for (const b of brief) expect(text).toContain(b.text);
  });
  it('never includes unclear or missing decisions', () => {
    const ids = createBrief(rows).map((b) => b.id);
    for (const id of ['scope', 'style', 'content', 'audience']) expect(ids).not.toContain(id);
  });
  it('edits a line, flags it as edited, and can restore the client words', () => {
    let brief = createBrief(rows);
    brief = editItem(brief, 'type', 'online bakery store');
    expect(brief.find((b) => b.id === 'type')).toMatchObject({ edited: true, text: 'online bakery store' });
    brief = restoreItem(brief, 'type');
    expect(brief.find((b) => b.id === 'type')).toMatchObject({ edited: false, text: 'online store' });
  });
  it('toggles the checklist tick', () => {
    const brief = toggleDone(createBrief(rows), 'budget');
    expect(brief.find((b) => b.id === 'budget').done).toBe(true);
  });
  it('adds and removes a manual line, ignoring empty input', () => {
    let brief = createBrief(rows);
    const n = brief.length;
    expect(addManualItem(brief, '', 'x')).toHaveLength(n);
    brief = addManualItem(brief, 'Hosting', 'on our own server');
    expect(brief).toHaveLength(n + 1);
    const added = brief.find((b) => b.manual);
    expect(removeManualItem(brief, added.id)).toHaveLength(n);
  });
  it('does not remove a non-manual line through removeManualItem', () => {
    const brief = createBrief(rows);
    expect(removeManualItem(brief, 'type')).toHaveLength(brief.length);
  });
  it('keeps manual item IDs unique after deleting an earlier line', () => {
    let brief = addManualItem([], 'Hosting', 'Managed hosting');
    const removed = brief[0].id;
    brief = addManualItem(brief, 'Support', 'One week');
    brief = addManualItem(removeManualItem(brief, removed), 'Content', 'Client provides copy');
    expect(new Set(brief.map(({ id }) => id)).size).toBe(2);
  });
  it('restores an edit and checkmark when undo restores the original evidence', () => {
    const original = labelRequest('Need 5 pages.').rows;
    const revised = labelRequest('Actually 7 pages.').rows;
    const items = toggleDone(editItem(createBrief(original), 'scope', 'Five pages per agreement'), 'scope');
    const updated = updateDraft({ items, history: new Map() }, revised);
    expect(updated.items[0]).toMatchObject({ text: '7 pages', done: false });
    expect(updateDraft(updated, original).items[0]).toMatchObject({ text: 'Five pages per agreement', done: true });
  });
});

describe('BriefEditor', () => {
  it('renders editable inputs, labels and the add-by-hand form', () => {
    const out = renderToStaticMarkup(<BriefEditor brief={createBrief(rows)} onChange={() => {}} />);
    expect(out).toContain('Draft brief and checklist');
    expect(out).toContain('launch by 15 March');
    expect(out).toContain('Add line');
    expect(out).toContain('type="checkbox"');
  });
  it('shows an empty state when nothing is confirmed', () => {
    const out = renderToStaticMarkup(<BriefEditor brief={[]} onChange={() => {}} />);
    expect(out).toContain('Nothing is confirmed yet');
  });
});

describe('BriefEditor accessibility', () => {
  it('gives each tick a distinct accessible name', () => {
    const out = renderToStaticMarkup(<BriefEditor brief={createBrief(rows)} onChange={() => {}} />);
    expect(out).toContain('aria-label="Mark Budget as checked"');
    expect(out).toContain('aria-label="Mark Deadline as checked"');
  });
});
