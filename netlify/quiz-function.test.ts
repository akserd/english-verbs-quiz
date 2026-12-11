import { describe, expect, it } from 'vitest';
import { FakeLlm } from '../tests/fakes/fake-llm';
import { createHandler } from './functions/quiz';

describe('quiz handler', () => {
  it('returns method_not_allowed body on GET', async () => {
    const r = await createHandler({ getLlm: () => new FakeLlm() })(new Request('http://x/api/quiz'));
    expect(await r.json()).toEqual({ error: 'method_not_allowed' });
  });
  it('maps a thrown client error to 502 llm_error', async () => {
    const h = createHandler({ getLlm: () => new FakeLlm(new Error('HTTP 429'), new Error('HTTP 429')) });
    const r = await h(new Request('http://x/api/quiz', { method: 'POST', body: JSON.stringify({ action: 'generate', direction: 'en-fr', verbType: 'regular', difficulty: 'easy' }) }));
    expect(r.status).toBe(502);
  });
});
