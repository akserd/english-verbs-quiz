import { describe, expect, it } from 'vitest';
import { qManquer } from '../../tests/fakes/fixtures';
import { buildCorrectionPrompt, buildGenerationPrompt } from './prompts';

describe('buildCorrectionPrompt', () => {
  it('wraps the answer in <answer> delimiters', () => {
    expect(buildCorrectionPrompt({ question: qManquer, userAnswer: 'miss' }).prompt).toContain('<answer>miss</answer>');
  });
  it('states that the answer is expected in English for fr-en', () => {
    expect(buildCorrectionPrompt({ question: qManquer, userAnswer: 'x' }).prompt).toContain('answer expected in English');
  });
});

describe('buildGenerationPrompt', () => {
  it('omits the avoid list when a review verb is forced', () => {
    const p = buildGenerationPrompt({ direction: 'en-fr', verbType: 'regular', difficulty: 'easy', avoid: ['miss'], reviewVerb: 'seek' });
    expect(p.prompt).not.toContain('miss');
  });
});
