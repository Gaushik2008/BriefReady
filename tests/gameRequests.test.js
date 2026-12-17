import { describe, it, expect } from 'vitest';
import { analyseFast } from '../src/engine/analyse.js';
import { detectProjectType, coverTopics, topicQuestions } from '../src/engine/projectTypes.js';
import { buildQuestions } from '../src/engine/questions.js';

const row = (r, id) => r.rows.find((x) => x.id === id);
const topic = (text, id) => coverTopics(text, 'game').find((t) => t.id === id);
const asked = (text) => {
  const r = analyseFast(text);
  const topics = coverTopics(r.text, 'game');
  return { r, topics, questions: buildQuestions(r.rows, topicQuestions(topics)) };
};

describe('game project intelligence', () => {
  it('reads "Build a 3D game." as a Game with 3D confirmed and everything else unspecified', () => {
    const text = 'Build a 3D game.';
    const r = analyseFast(text);
    expect(detectProjectType(text)).toMatchObject({ id: 'game', label: 'Game' });
    expect(row(r, 'type')).toMatchObject({ status: 'confirmed', quote: '3D game' });
    expect(row(r, 'style').status).toBe('missing');
    for (const id of ['deadline', 'scope', 'budget', 'content', 'audience']) expect(row(r, id).status).toBe('missing');
    expect(topic(text, 'dimensionality')).toMatchObject({ status: 'confirmed', quote: '3D' });
    for (const id of ['genre', 'platforms', 'mechanics', 'multiplayer', 'art-style', 'reference']) {
      expect(topic(text, id).status).toBe('missing');
    }
  });

  it('does not classify 3D as an art style and does not ask whether the game is 2D or 3D', () => {
    const { r, topics, questions } = asked('Build a 3D game.');
    expect(row(r, 'style').status).toBe('missing');
    expect(topics.find((t) => t.id === 'art-style').status).toBe('missing');
    const ids = questions.map((q) => q.id);
    expect(ids).not.toContain('topic-dimensionality');
    expect(questions.some((q) => /2D or 3D/i.test(q.text))).toBe(false);
    for (const id of ['topic-genre', 'topic-platforms', 'topic-mechanics']) expect(ids).toContain(id);
    expect(questions.find((q) => q.id === 'topic-genre').text).toMatch(/genre/i);
    expect(questions.find((q) => q.id === 'topic-platforms').text).toMatch(/platforms/i);
  });

  it('does not assume a game engine, graphics style, platform or multiplayer mode', () => {
    const { r, topics } = asked('Build a 3D game.');
    expect(r.text).not.toMatch(/unity|unreal|godot/i);
    expect(topics.find((t) => t.id === 'multiplayer').status).toBe('missing');
    expect(topics.find((t) => t.id === 'platforms').status).toBe('missing');
  });

  it('recognises a 2D platformer with dimensionality and genre grounded in the request', () => {
    const text = 'Build a 2D platformer.';
    const r = analyseFast(text);
    expect(detectProjectType(text).id).toBe('game');
    expect(row(r, 'type')).toMatchObject({ status: 'confirmed', quote: '2D platformer' });
    expect(topic(text, 'dimensionality')).toMatchObject({ status: 'confirmed', quote: '2D' });
    expect(topic(text, 'genre')).toMatchObject({ status: 'confirmed', quote: 'platformer' });
  });

  it('keeps multiplayer as partially stated when only the word multiplayer is given', () => {
    const text = 'Create a multiplayer 3D racing game.';
    const r = analyseFast(text);
    expect(row(r, 'type').status).toBe('confirmed');
    expect(topic(text, 'dimensionality')).toMatchObject({ status: 'confirmed', quote: '3D' });
    expect(topic(text, 'genre')).toMatchObject({ status: 'confirmed', quote: 'racing' });
    expect(topic(text, 'multiplayer')).toMatchObject({ status: 'unclear', quote: 'multiplayer' });
    expect(topic(text, 'platforms').status).toBe('missing');
    expect(topic(text, 'mechanics').status).toBe('missing');
    const q = topicQuestions(coverTopics(text, 'game')).find((x) => x.id === 'topic-multiplayer');
    expect(q.text).toMatch(/^You mentioned "multiplayer"\./);
  });

  it('records pixel-art and realistic-looking as visual style without promoting them to 3D', () => {
    expect(topic('Develop a pixel-art horror game.', 'art-style')).toMatchObject({ status: 'confirmed', quote: 'pixel-art' });
    expect(topic('Develop a pixel-art horror game.', 'genre')).toMatchObject({ status: 'confirmed', quote: 'horror' });
    expect(topic('Build a realistic-looking mobile game.', 'art-style')).toMatchObject({ status: 'confirmed', quote: 'realistic-looking' });
    expect(topic('Build a realistic-looking mobile game.', 'platforms')).toMatchObject({ status: 'confirmed', quote: 'mobile' });
  });

  it('treats a named reference product as unclear inspiration, not as a feature list', () => {
    const text = 'Make a game like Minecraft.';
    const { r, topics } = asked(text);
    expect(row(r, 'type')).toMatchObject({ status: 'confirmed', quote: 'game' });
    expect(topics.find((t) => t.id === 'reference')).toMatchObject({ status: 'unclear', quote: 'like Minecraft' });
    expect(topics.find((t) => t.id === 'mechanics').status).toBe('missing');
    expect(topics.find((t) => t.id === 'genre').status).toBe('missing');
    expect(row(r, 'scope').status).toBe('missing');
  });

  it('does not ask about hosting or domains for a game', () => {
    const { questions } = asked('Build a 3D game.');
    expect(questions.some((q) => /domain and hosting/i.test(q.text))).toBe(false);
  });
});
