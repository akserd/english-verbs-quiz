// STUB — implemented by feature F02. Keep the exported signature.
import { NotImplementedError, type LlmClient } from './types';

export interface GeminiClientOptions {
  apiKey: string;
  model: string;
  /** Injected for tests; defaults to global fetch / the @google/genai SDK. */
  fetchImpl?: typeof fetch;
}

export function createGeminiClient(_opts: GeminiClientOptions): LlmClient {
  throw new NotImplementedError('F02 createGeminiClient');
}
