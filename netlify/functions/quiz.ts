// POST /api/quiz (feature F05). Keep `createHandler`, the default export and `config`.
import { ApiRequestSchema, type ApiError, type ApiResponse } from '../../src/shared/contract';
import { createGeminiClient } from '../../src/server/llm/gemini';
import type { LlmClient } from '../../src/server/llm/types';
import { correctAnswer, generateQuestion } from '../../src/server/quiz';

export interface HandlerDeps {
  /** Returns null when GEMINI_API_KEY is missing. */
  getLlm: () => LlmClient | null;
}

const json = (body: ApiResponse | ApiError, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export function createHandler(deps: HandlerDeps): (req: Request) => Promise<Response> {
  return async (req) => {
    if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

    let raw: unknown;
    try {
      raw = await req.json();
    } catch {
      return json({ error: 'bad_request' }, 400);
    }
    const parsed = ApiRequestSchema.safeParse(raw);
    if (!parsed.success) return json({ error: 'bad_request' }, 400);

    const llm = deps.getLlm();
    if (!llm) return json({ error: 'config' }, 500);

    try {
      const body = parsed.data;
      if (body.action === 'generate') {
        const { direction, verbType, difficulty, avoid, reviewVerb } = body;
        const question = await generateQuestion(llm, { direction, verbType, difficulty, avoid, reviewVerb });
        return json({ action: 'generate', question }, 200);
      }
      return json({ action: 'correct', correction: await correctAnswer(llm, { question: body.question, userAnswer: body.userAnswer }) }, 200);
    } catch (err) {
      // Log only the error class: never the raw model output or the key.
      console.error('quiz llm_error', err instanceof Error ? err.name : typeof err);
      return json({ error: 'llm_error' }, 502);
    }
  };
}

export default createHandler({
  getLlm: () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return null;
    return createGeminiClient({ apiKey, model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite' });
  },
});

export const config = { path: '/api/quiz' };
