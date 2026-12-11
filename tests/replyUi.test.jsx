import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import ReplyLoop from '../src/components/ReplyLoop.jsx';
import { labelRequest } from '../src/engine/labeller.js';
import { applyReply, auditTrail, createLoop } from '../src/engine/replyLoop.js';

const original = 'The website must be completed within two weeks. Build a portfolio website.';
const mk = (replyText) => {
  const loop = applyReply(createLoop(labelRequest(original, []).rows, original), replyText, labelRequest(replyText, []).rows);
  return renderToStaticMarkup(<ReplyLoop trail={auditTrail(loop)} onReply={() => {}} onToggle={() => {}} busy={false} />);
};

describe('ReplyLoop shows conflicts and scope growth', () => {
  it('offers Use new value / Keep original for an unmarked conflict', () => {
    const out = mk('We can deliver it in six weeks.');
    expect(out).toContain('Conflict');
    expect(out).toContain('Use new value');
    expect(out).toContain('Keep original');
  });
  it('flags new scope with the client\'s words and why it matters', () => {
    const out = mk('Also add an admin dashboard.');
    expect(out).toContain('Scope grows');
    expect(out).toContain('admin dashboard');
    expect(out).toContain('second interface');
  });
  it('escapes HTML in a reply quote', () => {
    const out = mk('Also add <img src=x onerror=alert(1)> an admin dashboard.');
    expect(out).not.toContain('<img');
  });
});
