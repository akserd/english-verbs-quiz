// PROTECTED. Daily request counter for the shared Gemini key (resets at midnight Pacific, like Gemini quotas).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export const pacificDay = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });

export class QuotaExceededError extends Error {}

export class Quota {
  constructor(
    private readonly file: string,
    readonly budget: number,
    private readonly now: () => Date = () => new Date(),
  ) {}
  used(): number {
    try {
      const s = JSON.parse(readFileSync(this.file, 'utf8')) as { day: string; count: number };
      return s.day === pacificDay(this.now()) ? s.count : 0;
    } catch {
      return 0;
    }
  }
  remaining(): number {
    return Math.max(0, this.budget - this.used());
  }
  /** Call before every live request. Throws when the eval budget for today is spent. */
  take(): void {
    const used = this.used();
    if (used >= this.budget) throw new QuotaExceededError(`Eval quota spent: ${used}/${this.budget} today (Pacific). Stop live evals until tomorrow.`);
    mkdirSync(dirname(this.file), { recursive: true });
    writeFileSync(this.file, JSON.stringify({ day: pacificDay(this.now()), count: used + 1 }));
  }
}
