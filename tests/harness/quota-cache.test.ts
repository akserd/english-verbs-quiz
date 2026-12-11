import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cachingClient, CacheMissError } from '../../evals/lib/cache';
import { pacificDay, Quota, QuotaExceededError } from '../../evals/lib/quota';
import { FakeLlm } from '../fakes/fake-llm';
import type { LlmRequest } from '../../src/server/llm/types';

const tmp = () => mkdtempSync(join(tmpdir(), 'vq-'));
const req: LlmRequest = { kind: 'correct', system: 's', prompt: 'p', jsonSchema: {} };

describe('harness: quota', () => {
  it('counts per Pacific day and blocks at budget', () => {
    let now = new Date('2026-12-11T07:00:00Z'); // 23:00 Pacific on Dec 10
    const q = new Quota(join(tmp(), 'q.json'), 2, () => now);
    expect(pacificDay(now)).toBe('2026-12-10');
    q.take();
    q.take();
    expect(() => q.take()).toThrow(QuotaExceededError);
    now = new Date('2026-12-11T09:00:00Z'); // next Pacific day
    expect(q.remaining()).toBe(2);
  });
});

describe('harness: record/replay cache', () => {
  it('records live outputs, replays them without calls, and misses in replay mode', async () => {
    const dir = tmp();
    const fake = new FakeLlm({ v: 1 });
    const q = new Quota(join(dir, 'q.json'), 5);
    const rec = cachingClient({ dir, model: 'm', live: fake, quota: q });
    expect(await rec.generateJson(req)).toEqual({ v: 1 });
    expect(await rec.generateJson(req)).toEqual({ v: 1 });
    expect(fake.calls).toHaveLength(1);
    expect(q.used()).toBe(1);
    const replay = cachingClient({ dir, model: 'm' });
    expect(await replay.generateJson(req)).toEqual({ v: 1 });
    await expect(replay.generateJson({ ...req, prompt: 'changed' })).rejects.toBeInstanceOf(CacheMissError);
    expect(replay.stats.misses).toBe(1);
  });

  it('does not call the model when quota is spent', async () => {
    const dir = tmp();
    const fake = new FakeLlm({ v: 1 });
    const c = cachingClient({ dir, model: 'm', live: fake, quota: new Quota(join(dir, 'q.json'), 0) });
    await expect(c.generateJson(req)).rejects.toBeInstanceOf(QuotaExceededError);
    expect(fake.calls).toHaveLength(0);
    expect(c.stats.quotaHits).toBe(1);
  });
});
