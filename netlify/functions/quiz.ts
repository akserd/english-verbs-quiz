// STUB — implemented by feature F05. Keep `createHandler`, the default export and `config`.
import type { LlmClient } from '../../src/server/llm/types';

export interface HandlerDeps {
  /** Returns null when GEMINI_API_KEY is missing. */
  getLlm: () => LlmClient | null;
}

export function createHandler(_deps: HandlerDeps): (req: Request) => Promise<Response> {
  return async () => new Response(JSON.stringify({ error: 'config' }), { status: 500 });
}

export default createHandler({ getLlm: () => null });

export const config = { path: '/api/quiz' };
