import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadFeatures } from '../support/features';

describe('harness: features backlog', () => {
  const fs = loadFeatures();
  it('ids unique, statuses valid, dependencies exist', () => {
    const ids = fs.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const f of fs) {
      expect(['todo', 'in_progress', 'done', 'blocked']).toContain(f.status);
      f.dependsOn.forEach((d) => expect(ids).toContain(d));
      if (f.status === 'blocked') expect(f.blockedReason).toBeTruthy();
    }
  });
  it('at most one feature in progress; done features have done dependencies', () => {
    expect(fs.filter((f) => f.status === 'in_progress').length).toBeLessThanOrEqual(1);
    for (const f of fs.filter((x) => x.status === 'done')) for (const d of f.dependsOn) expect(fs.find((x) => x.id === d)?.status).toBe('done');
  });
  it('every feature except F09 has an acceptance spec file', () => {
    const files = readdirSync('tests/acceptance');
    for (const f of fs.filter((x) => x.id !== 'F09')) expect(files.some((n) => n.startsWith(`${f.id}.`)), f.id).toBe(true);
    expect(existsSync('evals/thresholds.json')).toBe(true);
  });
});
