import { expect, it } from 'vitest';
import { describeFeature } from '../support/feature-gate';
import { FakeLlm } from '../fakes/fake-llm';
import { qLie } from '../fakes/fixtures';
import { buildGenerationPrompt } from '../../src/server/prompts';
import { generateQuestion } from '../../src/server/quiz';
import { LlmOutputError } from '../../src/server/llm/types';
import type { GenerateRequest } from '../../src/shared/contract';

const req: GenerateRequest = { direction: 'en-fr', verbType: 'irregular', difficulty: 'medium', avoid: [] };

describeFeature('F03', 'Question generation', () => {
  it('returns a validated Question and calls the LLM once with kind=generate and a JSON schema', async () => {
    const llm = new FakeLlm(qLie);
    await expect(generateQuestion(llm, req)).resolves.toEqual(qLie);
    expect(llm.calls).toHaveLength(1);
    const call = llm.calls[0]!;
    expect(call.kind).toBe('generate');
    const props = Object.keys((call.jsonSchema as { properties?: object }).properties ?? {});
    expect(props).toEqual(expect.arrayContaining(['shownVerb', 'sentence', 'sense', 'englishBase']));
  });

  it('forces direction, verbType and difficulty to the requested values', async () => {
    const llm = new FakeLlm({ ...qLie, difficulty: 'hard', verbType: 'regular' });
    const q = await generateQuestion(llm, req);
    expect(q).toMatchObject({ direction: 'en-fr', verbType: 'irregular', difficulty: 'medium' });
  });

  it('prompt encodes the settings, the difficulty definitions and the avoid list', () => {
    const p = buildGenerationPrompt({ direction: 'fr-en', verbType: 'regular', difficulty: 'hard', avoid: ['miss', 'lack'] });
    const text = `${p.system}\n${p.prompt}`.toLowerCase();
    for (const w of ['easy', 'medium', 'hard', 'regular', 'irregular', 'french', 'english', 'miss', 'lack']) expect(text).toContain(w);
  });

  it('prompt forces the review verb when given', () => {
    const p = buildGenerationPrompt({ ...req, reviewVerb: 'seek' });
    expect(`${p.system}\n${p.prompt}`).toContain('seek');
  });

  it('retries once on invalid output then succeeds', async () => {
    const llm = new FakeLlm({ nope: true }, qLie);
    await expect(generateQuestion(llm, req)).resolves.toEqual(qLie);
    expect(llm.calls).toHaveLength(2);
  });

  it('treats an avoided verb as invalid (retry)', async () => {
    const other = { ...qLie, shownVerb: 'to seek', sentence: 'They seek advice.', englishBase: 'seek' };
    const llm = new FakeLlm(qLie, other);
    await expect(generateQuestion(llm, { ...req, avoid: ['lie'] })).resolves.toEqual(other);
    expect(llm.calls).toHaveLength(2);
  });

  it('throws LlmOutputError when the review verb is not honoured twice', async () => {
    const llm = new FakeLlm(qLie, qLie);
    await expect(generateQuestion(llm, { ...req, reviewVerb: 'seek' })).rejects.toBeInstanceOf(LlmOutputError);
  });

  it('throws LlmOutputError after two invalid outputs, and rejects an invalid request', async () => {
    await expect(generateQuestion(new FakeLlm('x', 'y'), req)).rejects.toBeInstanceOf(LlmOutputError);
    await expect(generateQuestion(new FakeLlm(qLie), { ...req, direction: 'xx' as never })).rejects.toThrow();
  });
});
