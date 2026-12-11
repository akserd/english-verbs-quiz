// Stop hook = the loop's stop condition.
// Always: Claude may not stop while `check:fast` is red (after edits since the last green check).
// Autopilot (.claude/state/autopilot exists, created by the build-app skill): Claude may not stop
// until every feature is done or blocked. Safety valve: MAX blocks in a row, then stop and report.
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, readInput } from './lib.mjs';

readInput();
const state = join(ROOT, '.claude/state');
mkdirSync(state, { recursive: true });
const autopilot = existsSync(join(state, 'autopilot'));
const MAX = Number(process.env.HARNESS_MAX_BLOCKS || (autopilot ? 60 : 4));
const counterFile = join(state, 'stop-blocks');
const blocks = existsSync(counterFile) ? Number(readFileSync(counterFile, 'utf8')) || 0 : 0;
const sh = (cmd) => execSync(cmd, { cwd: ROOT, stdio: 'pipe', timeout: 600_000 }).toString();

const allow = (msg) => {
  writeFileSync(counterFile, '0');
  if (msg) process.stdout.write(JSON.stringify({ systemMessage: msg }));
  process.exit(0);
};
const block = (reason) => {
  if (blocks + 1 > MAX) {
    writeFileSync(counterFile, '0');
    rmSync(join(state, 'autopilot'), { force: true });
    process.stdout.write(JSON.stringify({ systemMessage: `Harness: stopped after ${MAX} loop iterations without convergence. Report what is blocking to the human.` }));
    process.exit(0);
  }
  writeFileSync(counterFile, String(blocks + 1));
  process.stdout.write(JSON.stringify({ decision: 'block', reason: `[loop ${blocks + 1}/${MAX}] ${reason}` }));
  process.exit(0);
};

// 1. Code must be green (skip if nothing changed since the last green check).
const tree = sh(`git ls-files -m -o --exclude-standard | xargs -r cat 2>/dev/null | sha1sum | cut -c1-12`).trim();
let last = {};
try {
  last = JSON.parse(readFileSync(join(state, 'last-check.json'), 'utf8'));
} catch {
  // no previous check
}
if (!(last.ok && last.tree === tree)) {
  try {
    sh('bash scripts/check.sh fast');
  } catch (e) {
    const out = `${e.stdout ?? ''}`.split('\n').slice(0, 40).join('\n');
    block(`Checks are red. Fix them before stopping:\n${out}`);
  }
}

// 2. Autopilot: keep going until the backlog is finished.
if (!autopilot) allow();
const status = JSON.parse(sh('npx tsx scripts/feature.ts status'));
if (status.open.length > 0) {
  block(`Autopilot on, open features: ${status.open.join(', ')}. Commit if green, then run \`npm run feature -- next\` and continue with the implement-feature skill.`);
}
rmSync(join(state, 'autopilot'), { force: true });
allow(status.blocked.length ? `Backlog finished except blocked: ${status.blocked.join(', ')}. Report to the human.` : 'Backlog finished: all features done.');
