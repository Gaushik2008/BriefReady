import { describe, expect, it } from 'vitest';
import { labelRequest } from '../src/engine/labeller.js';
import { internalConflicts } from '../src/engine/conflicts.js';
import { detectProjectType, coverTopics, topicQuestions } from '../src/engine/projectTypes.js';
import { detectNewScope } from '../src/engine/scopeCreep.js';
import { buildScopeBoundaries } from '../src/engine/scopeBoundaries.js';
import { assessReadiness } from '../src/engine/readiness.js';

describe('Round 2 evidence and interpretation regressions', () => {
  it('rejects a verbatim quote that does not support the selected decision', () => {
    const result = labelRequest('Build a website for a bakery.', [
      { decision: 'style', status: 'confirmed', quote: 'Build a website', source: 'llm' },
      { decision: 'audience', status: 'confirmed', quote: 'Build a website', source: 'llm' },
    ]);
    expect(result.statuses.style).toBe('missing');
    expect(result.statuses.audience).toBe('missing');
    expect(result.droppedCount).toBe(2);
  });

  it('keeps explicitly excluded shipping out of included scope and follow-up questions', () => {
    const text = 'Build an online store for a bakery. No shipping.';
    const type = detectProjectType(text);
    const topics = coverTopics(text, type.id);
    expect(topics.find((topic) => topic.id === 'shipping')).toMatchObject({ status: 'excluded', ask: false });
    expect(topicQuestions(topics).some((question) => question.id === 'topic-shipping')).toBe(false);
    expect(buildScopeBoundaries({ rows: [], texts: [text] }).excluded).toContainEqual({ quote: 'No shipping' });
  });

  it('classifies each scope addition by its own clause', () => {
    const result = detectNewScope('Maybe add a blog later, but add payment integration now.', ['Build a portfolio website.']);
    expect(result.map(({ id }) => id)).toEqual(['payments']);
  });

  it('does not interpret a stated budget range as two competing budgets', () => {
    expect(internalConflicts('Budget between ₹20,000 and ₹30,000')).toEqual([]);
    expect(internalConflicts('Budget ₹20,000 or ₹30,000')[0]).toMatchObject({ decision: 'budget' });
  });

  it('uses the conflict-specific action in readiness next steps', () => {
    const rows = labelRequest('Finish within three weeks.').rows;
    const readiness = assessReadiness({ rows, conflicts: [{ decision: 'deadline' }] });
    expect(readiness.nextActions.find(({ label }) => label === 'Deadline readiness')?.action).toMatch(/resolve the conflicting statements/i);
  });
});
