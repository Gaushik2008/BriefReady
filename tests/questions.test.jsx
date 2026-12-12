import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import QuestionList from '../src/components/QuestionList.jsx';
import { labelRequest } from '../src/engine/labeller.js';
import { buildQuestions, formatQuestions } from '../src/engine/questions.js';
import fixtures from './fixtures/requests.json';

const modern = [
  { decision: 'type', status: 'confirmed', quote: 'website', source: 'llm' },
  { decision: 'style', status: 'unclear', quote: 'modern', source: 'llm' },
  { decision: 'deadline', status: 'unclear', quote: 'quickly', source: 'llm' },
];
const rows = labelRequest('Build a modern website quickly.', modern).rows;

describe('buildQuestions', () => {
  it('gives the six questions for "Build a modern website quickly." in plan order', () => {
    const q = buildQuestions(rows);
    expect(q.map((x) => x.id)).toEqual(['deadline', 'scope', 'budget', 'content', 'audience', 'style']);
    expect(q.map((x) => x.priority)).toEqual(['P1', 'P1', 'P1', 'P2', 'P2', 'P3']);
  });
  it('quotes the client in the style question', () => {
    expect(buildQuestions(rows).at(-1).text).toMatch(/^You said "modern": .*share a design/);
  });
  it('asks the specific conflict question instead of the generic decision question', () => {
    const conflict = { id: 'conflict-budget', decision: 'budget', priority: 'P1', text: 'Which amount applies?' };
    expect(buildQuestions(rows, [conflict]).filter(({ id }) => id.includes('budget'))).toEqual([conflict]);
  });
  it('asks nothing about confirmed decisions', () => {
    expect(buildQuestions(rows).map((x) => x.id)).not.toContain('type');
  });
  it('matches the plan question counts for the fixtures with no LLM help beyond rules', () => {
    const one = fixtures.find((f) => f.id === 1);
    const q = buildQuestions(labelRequest(one.text, [{ decision: 'scope', status: 'unclear', quote: 'Add AI', source: 'llm' }]).rows);
    expect(q).toHaveLength(one.expected.questions);
    expect(q.at(-1).id).toBe('type'); // no priority, so last
  });
});

describe('formatQuestions', () => {
  const q = buildQuestions(rows);
  it('numbers all questions as paste-ready text', () => {
    const t = formatQuestions(q);
    expect(t).toContain('1. Deadline:');
    expect(t).toContain('6. Style:');
  });
  it('P1 only keeps Deadline, Scope and Budget', () => {
    const t = formatQuestions(q, { onlyP1: true });
    expect(t).toContain('3. Budget:');
    expect(t).not.toContain('Style');
    expect(t).not.toContain('Audience');
  });
  it('returns empty text when there is nothing to ask', () => {
    expect(formatQuestions([])).toBe('');
  });
});

describe('QuestionList', () => {
  it('renders questions, priority pills and both copy buttons', () => {
    const out = renderToStaticMarkup(<QuestionList questions={buildQuestions(rows)} />);
    expect(out).toContain('Copy all');
    expect(out).toContain('Copy P1 only');
    expect(out).toContain('P1');
    expect(out).toContain('By what date must this be live');
  });
  it('shows an empty state when every decision is confirmed', () => {
    expect(renderToStaticMarkup(<QuestionList questions={[]} />)).toContain('No questions needed');
  });
});
