// STUB — implemented by feature F07. Keep the exported signatures.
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

export function createProgressStore(_storage: Storage): ProgressStore {
  throw new Error('NOT_IMPLEMENTED: F07 createProgressStore');
}
