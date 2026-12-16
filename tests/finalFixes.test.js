import { describe, it, expect } from 'vitest';
import { createLoop, applyReply, currentRows, scopeState } from '../src/engine/replyLoop.js';
import { labelRequest } from '../src/engine/labeller.js';
import { buildScopeBoundaries } from '../src/engine/scopeBoundaries.js';

const start = (t) => createLoop(labelRequest(t, []).rows ?? labelRequest(t, []), t);
const reply = (loop, t) => applyReply(loop, t, (labelRequest(t, []).rows ?? labelRequest(t, [])));
const typeOf = (loop) => currentRows(loop).find((r) => r.id === 'type');

describe('feature words in a reply do not become the project type', () => {
  it('"admin dashboard" is scope, not type', () => {
    const l = reply(start('Build a modern website quickly.'), 'Also add payments and an admin dashboard.');
    expect(typeOf(l).status).not.toBe('confirmed');
    expect(l.replies[0].newScope.map((s) => s.id)).toContain('admin');
  });
  it('"We don\'t need a blog" does not confirm the type', () => {
    const l = reply(start('Build a modern website quickly.'), "We don't need a blog.");
    expect(typeOf(l).status).not.toBe('confirmed');
  });
});

describe('a feature pushed to a later phase leaves the current scope', () => {
  it('payments added then deferred ends up in later, not new', () => {
    let l = start('Build a modern website quickly.');
    l = reply(l, 'Also add payments and an admin dashboard.');
    l = reply(l, 'Payments can wait until phase two.');
    const s = scopeState(l);
    expect(s.newScope.map((x) => x.id)).toEqual(['admin']);
    expect(s.later.map((x) => x.id)).toEqual(['payments']);
    const b = buildScopeBoundaries({ rows: currentRows(l), texts: [], ...s });
    expect(b.needsAgreement.some((n) => n.label === 'Online payments')).toBe(false);
    expect(b.later.map((x) => x.label)).toEqual(['Online payments']);
  });
});

import { analyseFast } from '../src/engine/analyse.js';
describe('a stated project type and audience are not left unconfirmed', () => {
  const r = analyseFast('Build a modern website quickly for dental clinic');
  const row = (id) => r.rows.find((x) => x.id === id);
  it('confirms the type from the word "website"', () => {
    expect(row('type').status).toBe('confirmed');
    expect(row('type').quote.toLowerCase()).toContain('website');
  });
  it('shows "for dental clinic" as a partly stated audience', () => {
    expect(row('audience').status).toBe('unclear');
    expect(row('audience').quote).toBe('for dental clinic');
  });
});
