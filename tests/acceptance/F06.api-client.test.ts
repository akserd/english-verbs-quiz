import { afterEach, expect, it, vi } from 'vitest';
import { describeFeature } from '../support/feature-gate';
import { correctionLie, qLie } from '../fakes/fixtures';
import { ApiError, fetchQuestion, submitAnswer } from '../../src/client/api';

const reply = (status: number, body: unknown) => vi.fn(async () => new Response(JSON.stringify(body), { status }));

describeFeature('F06', 'API client', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('fetchQuestion POSTs action=generate to /api/quiz and returns the Question', async () => {
    const f = reply(200, { action: 'generate', question: qLie });
    vi.stubGlobal('fetch', f);
    await expect(fetchQuestion({ direction: 'en-fr', verbType: 'irregular', difficulty: 'easy', avoid: ['go'] })).resolves.toEqual(qLie);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/quiz');
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toMatchObject({ action: 'generate', direction: 'en-fr', avoid: ['go'] });
  });

  it('submitAnswer POSTs action=correct and returns the Correction', async () => {
    vi.stubGlobal('fetch', reply(200, { action: 'correct', correction: correctionLie }));
    await expect(submitAnswer({ question: qLie, userAnswer: 'x' })).resolves.toEqual(correctionLie);
  });

  it('throws ApiError on HTTP error or contract-invalid body', async () => {
    vi.stubGlobal('fetch', reply(502, { error: 'llm_error' }));
    await expect(submitAnswer({ question: qLie, userAnswer: 'x' })).rejects.toBeInstanceOf(ApiError);
    vi.stubGlobal('fetch', reply(200, { action: 'correct', correction: { nope: 1 } }));
    await expect(submitAnswer({ question: qLie, userAnswer: 'x' })).rejects.toBeInstanceOf(ApiError);
  });
});
