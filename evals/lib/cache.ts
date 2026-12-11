// PROTECTED. Record/replay wrapper around an LlmClient. Recordings are committed so replay evals cost 0 requests.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { LlmClient, LlmRequest } from '../../src/server/llm/types';
import type { Quota } from './quota';

export class CacheMissError extends Error {}

export const requestKey = (model: string, req: LlmRequest) =>
  createHash('sha256').update(JSON.stringify([model, req.kind, req.system, req.prompt, req.jsonSchema, req.temperature ?? null])).digest('hex').slice(0, 24);

export interface CachingOptions {
  dir: string;
  model: string;
  /** Live client; absent = replay only. */
  live?: LlmClient;
  quota?: Quota;
  /** Ignore existing recordings (re-sample). */
  fresh?: boolean;
  /** Minimum delay between live calls (rate limit). */
  minIntervalMs?: number;
  onLiveCall?: () => void;
}

export interface CachingClient extends LlmClient {
  /** Counters let the runner classify a case even if app code wraps the thrown error. */
  readonly stats: { misses: number; quotaHits: number };
}

export function cachingClient(o: CachingOptions): CachingClient {
  let last = 0;
  const stats = { misses: 0, quotaHits: 0 };
  return {
    stats,
    async generateJson(req) {
      const file = join(o.dir, req.kind, `${requestKey(o.model, req)}.json`);
      if (!o.fresh && existsSync(file)) return (JSON.parse(readFileSync(file, 'utf8')) as { output: unknown }).output;
      if (!o.live) {
        stats.misses++;
        throw new CacheMissError(`no recording for ${req.kind}`);
      }
      try {
        o.quota?.take();
      } catch (e) {
        stats.quotaHits++;
        throw e;
      }
      const wait = (o.minIntervalMs ?? 0) - (Date.now() - last);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      last = Date.now();
      o.onLiveCall?.();
      const output = await o.live.generateJson(req);
      mkdirSync(join(o.dir, req.kind), { recursive: true });
      writeFileSync(file, JSON.stringify({ model: o.model, kind: req.kind, recordedAt: new Date().toISOString(), output }, null, 1));
      return output;
    },
  };
}
