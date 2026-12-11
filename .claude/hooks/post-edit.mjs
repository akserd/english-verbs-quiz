// PostToolUse fast feedback after each edit: lint the file + project typecheck. Silent when green.
import { execSync } from 'node:child_process';
import { ROOT, readInput, rel } from './lib.mjs';

const ti = readInput().tool_input ?? {};
const file = ti.file_path ?? '';
if (!/\.(ts|tsx|js|mjs)$/.test(file)) process.exit(0);
const out = [];
const run = (label, cmd) => {
  try {
    execSync(cmd, { cwd: ROOT, stdio: 'pipe', timeout: 60_000 });
  } catch (e) {
    const text = `${e.stdout ?? ''}${e.stderr ?? ''}`.split('\n').filter((l) => l.trim()).slice(0, 15).join('\n');
    out.push(`${label}:\n${text}`);
  }
};
run('eslint', `npx eslint --max-warnings 0 "${rel(file)}"`);
run('tsc', 'npx tsc --noEmit --pretty false');
if (out.length) {
  process.stderr.write(`Fix before continuing (${rel(file)}):\n${out.join('\n')}`);
  process.exit(2);
}
