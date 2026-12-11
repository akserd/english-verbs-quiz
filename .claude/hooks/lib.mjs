// Shared helpers for hooks (Node, cross-platform). PROTECTED.
import { existsSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

export const ROOT = process.env.CLAUDE_PROJECT_DIR || resolve(import.meta.dirname, '../..');
export const readInput = () => {
  try {
    return JSON.parse(readFileSync(0, 'utf8') || '{}');
  } catch {
    return {};
  }
};
export const unlocked = () => existsSync(join(ROOT, '.harness-unlocked'));

// Files the loop must never edit: specs, contracts, tests written by the human/harness, eval data, tooling.
export const PROTECTED = [
  /^specs\//,
  /^src\/shared\/(contract|testids)\.ts$/,
  /^src\/server\/llm\/types\.ts$/,
  /^tests\//,
  /^evals\/(golden|reference|lib|cache)\//,
  /^evals\/(run\.ts|thresholds\.json)$/,
  /^evals\/reports\/live\.json$/,
  /^scripts\//,
  /^\.claude\/(hooks\/|settings\.json$)/,
  /^(vitest|playwright)\.config\.ts$/,
  /^(eslint\.config\.js|tsconfig\.json)$/,
  /^\.github\//,
  /^\.harness-unlocked$/,
];
export const rel = (p) => relative(ROOT, resolve(ROOT, p)).split('\\').join('/');
export const isProtected = (p) => PROTECTED.some((re) => re.test(rel(p)));
