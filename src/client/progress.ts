// Progress in localStorage (feature F07). Keep the exported signatures.
import { z } from 'zod';
import { AVOID_RECENT_COUNT, PROGRESS_STORAGE_KEY } from '../shared/contract';

export interface VerbProgress {
  seen: number;
  success: number;
  fail: number;
  lastResult: 'success' | 'fail';
  lastSeenAt: number;
}

export interface ProgressStats {
  seen: number;
  /** 0..1, 0 when nothing seen. */
  successRate: number;
  failedVerbs: string[];
}

export interface ProgressStore {
  record(englishBase: string, success: boolean, now?: number): void;
  get(englishBase: string): VerbProgress | undefined;
  stats(): ProgressStats;
  failedVerbs(): string[];
  /** Most recently seen bases, newest first, at most AVOID_RECENT_COUNT. */
  recent(): string[];
}

const count = z.number().int().nonnegative();
const StoredSchema = z.object({
  verbs: z.record(
    z.string(),
    z.object({ seen: count, success: count, fail: count, lastResult: z.enum(['success', 'fail']), lastSeenAt: z.number() }),
  ),
});
type Stored = z.infer<typeof StoredSchema>;

const key = (englishBase: string) => englishBase.trim().toLowerCase();

function load(storage: Storage): Stored {
  try {
    const raw = storage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return { verbs: {} };
    const parsed = StoredSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : { verbs: {} };
  } catch {
    return { verbs: {} };
  }
}

export function createProgressStore(storage: Storage): ProgressStore {
  const data = load(storage);
  const save = () => {
    try {
      storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Storage full or disabled: progress stays in memory for this session.
    }
  };
  const byRecency = () => Object.entries(data.verbs).sort((a, b) => b[1].lastSeenAt - a[1].lastSeenAt);
  const failedVerbs = () =>
    byRecency()
      .filter(([, v]) => v.fail > 0 && v.lastResult === 'fail')
      .map(([k]) => k);

  return {
    record(englishBase, success, now = Date.now()) {
      const k = key(englishBase);
      if (!k) return;
      const v = data.verbs[k] ?? { seen: 0, success: 0, fail: 0, lastResult: 'fail', lastSeenAt: 0 };
      data.verbs[k] = {
        seen: v.seen + 1,
        success: v.success + (success ? 1 : 0),
        fail: v.fail + (success ? 0 : 1),
        lastResult: success ? 'success' : 'fail',
        lastSeenAt: now,
      };
      save();
    },
    get: (englishBase) => {
      const v = data.verbs[key(englishBase)];
      return v ? { ...v } : undefined;
    },
    stats() {
      const all = Object.values(data.verbs);
      const attempts = all.reduce((n, v) => n + v.seen, 0);
      const ok = all.reduce((n, v) => n + v.success, 0);
      return { seen: all.length, successRate: attempts ? ok / attempts : 0, failedVerbs: failedVerbs() };
    },
    failedVerbs,
    recent: () => byRecency().slice(0, AVOID_RECENT_COUNT).map(([k]) => k),
  };
}
