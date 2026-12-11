// PreToolUse guard: keeps the loop honest (no editing tests/specs/evals to get green, no push, no hook bypass).
import { isProtected, PROTECTED, readInput, unlocked } from './lib.mjs';

const input = readInput();
const tool = input.tool_name ?? '';
const ti = input.tool_input ?? {};
const deny = (why) => {
  process.stderr.write(`BLOCKED by harness: ${why}\nIf the spec/test itself is wrong, stop and mark the feature blocked: npm run feature -- block <ID> "<why>".`);
  process.exit(2);
};
if (unlocked()) process.exit(0);

if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(tool)) {
  const p = ti.file_path ?? ti.notebook_path ?? '';
  if (p && isProtected(p)) deny(`${p} is protected (spec, contract, acceptance test, eval data or harness tooling).`);
}

if (tool === 'Bash') {
  const c = String(ti.command ?? '');
  if (/\bgit\s+push\b/.test(c)) deny('git push needs the human. Commit locally and report.');
  if (/--no-verify|HUSKY=0/.test(c)) deny('hook bypass is not allowed.');
  if (/harness-unlocked/.test(c)) deny('only the human can unlock the harness.');
  if (/specs\/features\.json/.test(c) && !/npm run feature/.test(c)) deny('change feature status only with `npm run feature -- ...`.');
  const writes = /(\bsed\s+-i|\btee\b|>\s*[^&\s]|\brm\b|\bmv\b|\bcp\b|\btruncate\b|git\s+(checkout|restore|reset|rm)\b|perl\s+-[a-z]*i|python3?\s+-c|node\s+-e)/;
  if (writes.test(c)) {
    const tokens = c.split(/[\s'"`;|&()<>]+/).filter(Boolean);
    const hit = tokens.find((t) => !t.startsWith('-') && PROTECTED.some((re) => re.test(t.replace(/^\.\//, ''))));
    if (hit) deny(`shell write touching protected path ${hit}.`);
  }
}
process.exit(0);
