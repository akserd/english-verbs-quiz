import { expect, it } from 'vitest';
import { describeFeature } from '../support/feature-gate';
import { FakeLlm } from '../fakes/fake-llm';
import { correctionLie, qLie } from '../fakes/fixtures';
import { createHandler } from '../../netlify/functions/quiz';
import { ApiResponseSchema } from '../../src/shared/contract';

const post = (body: unknown) =>
  new Request('http://x/api/quiz', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) });
const genBody = { action: 'generate', direction: 'en-fr', verbType: 'irregular', difficulty: 'medium' };

describeFeature('F05', 'Netlify Function /api/quiz', () => {
  it('405 on GET, 400 on invalid or non-JSON body', async () => {
    const h = createHandler({ getLlm: () => new FakeLlm() });
    expect((await h(new Request('http://x/api/quiz'))).status).toBe(405);
    const r1 = await h(post({ action: 'generate', direction: 'xx' }));
    expect(r1.status).toBe(400);
    expect(await r1.json()).toEqual({ error: 'bad_request' });
    expect((await h(post('{not json'))).status).toBe(400);
  });

  it('500 config when the key is missing', async () => {
    const r = await createHandler({ getLlm: () => null })(post(genBody));
    expect(r.status).toBe(500);
    expect(await r.json()).toEqual({ error: 'config' });
  });

  it('200 generate and 200 correct with contract-valid bodies', async () => {
    const h = createHandler({ getLlm: () => new FakeLlm(qLie, correctionLie) });
    const g = await h(post(genBody));
    expect(g.status).toBe(200);
    const gj = ApiResponseSchema.parse(await g.json());
    expect(gj).toEqual({ action: 'generate', question: qLie });
    const c = await h(post({ action: 'correct', question: qLie, userAnswer: "s'allonger" }));
    expect(c.status).toBe(200);
    expect(ApiResponseSchema.parse(await c.json())).toEqual({ action: 'correct', correction: correctionLie });
  });

  it('502 llm_error without leaking raw model output', async () => {
    const h = createHandler({ getLlm: () => new FakeLlm('RAW_GARBAGE', 'RAW_GARBAGE') });
    const r = await h(post(genBody));
    expect(r.status).toBe(502);
    const text = await r.text();
    expect(JSON.parse(text)).toEqual({ error: 'llm_error' });
    expect(text).not.toContain('RAW_GARBAGE');
  });
});
