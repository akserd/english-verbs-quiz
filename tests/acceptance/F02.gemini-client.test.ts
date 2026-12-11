import { expect, it, vi } from 'vitest';
import { describeFeature } from '../support/feature-gate';
import { createGeminiClient } from '../../src/server/llm/gemini';
import { LlmOutputError, type LlmRequest } from '../../src/server/llm/types';

const req: LlmRequest = { kind: 'generate', system: 'SYS', prompt: 'PROMPT', jsonSchema: { type: 'object' }, temperature: 0.2 };
const ok = (text: string) =>
  new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status: 200 });

describeFeature('F02', 'Gemini LlmClient', () => {
  it('calls generateContent with key in header, system, prompt, JSON mode and schema', async () => {
    const fetchImpl = vi.fn(async () => ok('{"a":1}'));
    const llm = createGeminiClient({ apiKey: 'SECRET', model: 'm-test', fetchImpl });
    await expect(llm.generateJson(req)).resolves.toEqual({ a: 1 });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(String(url)).toContain('generativelanguage.googleapis.com');
    expect(String(url)).toContain('models/m-test:generateContent');
    expect(String(url)).not.toContain('SECRET');
    expect(new Headers(init.headers).get('x-goog-api-key')).toBe('SECRET');
    const body = JSON.parse(String(init.body));
    expect(body.systemInstruction.parts[0].text).toBe('SYS');
    expect(body.contents[0].parts[0].text).toBe('PROMPT');
    expect(body.generationConfig.responseMimeType).toBe('application/json');
    expect(body.generationConfig.temperature).toBe(0.2);
    expect(body.generationConfig.responseJsonSchema ?? body.generationConfig.responseSchema).toEqual({ type: 'object' });
  });

  it('tolerates a ```json fenced answer', async () => {
    const llm = createGeminiClient({ apiKey: 'k', model: 'm', fetchImpl: vi.fn(async () => ok('```json\n{"b":2}\n```')) });
    await expect(llm.generateJson(req)).resolves.toEqual({ b: 2 });
  });

  it('throws LlmOutputError on non-JSON text or missing candidates', async () => {
    const bad = createGeminiClient({ apiKey: 'k', model: 'm', fetchImpl: vi.fn(async () => ok('not json')) });
    await expect(bad.generateJson(req)).rejects.toBeInstanceOf(LlmOutputError);
    const empty = createGeminiClient({
      apiKey: 'k',
      model: 'm',
      fetchImpl: vi.fn(async () => new Response(JSON.stringify({ candidates: [] }), { status: 200 })),
    });
    await expect(empty.generateJson(req)).rejects.toBeInstanceOf(LlmOutputError);
  });

  it('rejects on HTTP errors without leaking the key', async () => {
    const llm = createGeminiClient({
      apiKey: 'SECRET',
      model: 'm',
      fetchImpl: vi.fn(async () => new Response('{"error":{"message":"quota"}}', { status: 429 })),
    });
    const err = await llm.generateJson(req).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(Error);
    expect(String((err as Error).message)).toContain('429');
    expect(String((err as Error).message)).not.toContain('SECRET');
  });
});
