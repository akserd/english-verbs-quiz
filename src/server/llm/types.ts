// PROTECTED CONTRACT: the only way server code talks to an LLM. Tests inject a fake.
export interface LlmRequest {
  /** Stable label used for logs, caching and evals: "generate" | "correct". */
  kind: 'generate' | 'correct';
  system: string;
  prompt: string;
  /** JSON schema passed to Gemini as responseSchema / responseJsonSchema. */
  jsonSchema: Record<string, unknown>;
  temperature?: number;
}

export interface LlmClient {
  /** Returns the parsed JSON value produced by the model (not yet validated). */
  generateJson(req: LlmRequest): Promise<unknown>;
}

export class LlmOutputError extends Error {
  constructor(message: string, readonly raw?: unknown) {
    super(message);
    this.name = 'LlmOutputError';
  }
}

export class NotImplementedError extends Error {
  constructor(feature: string) {
    super(`NOT_IMPLEMENTED: ${feature}`);
    this.name = 'NotImplementedError';
  }
}
