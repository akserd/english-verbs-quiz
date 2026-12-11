import type { LlmClient, LlmRequest } from '../../src/server/llm/types';

/** Scripted LlmClient: returns queued values in order (an Error is thrown), records every call. */
export class FakeLlm implements LlmClient {
  readonly calls: LlmRequest[] = [];
  private readonly queue: unknown[];
  constructor(...responses: unknown[]) {
    this.queue = responses;
  }
  push(...responses: unknown[]): this {
    this.queue.push(...responses);
    return this;
  }
  async generateJson(req: LlmRequest): Promise<unknown> {
    this.calls.push(req);
    if (this.queue.length === 0) throw new Error('FakeLlm: no scripted response left');
    const next = this.queue.shift();
    if (next instanceof Error) throw next;
    return next;
  }
}
