// PROTECTED. Backlog state machine for the autonomous loop. The only allowed writer of specs/features.json.
//   npm run feature -- list | next | start F03 | done F03 | block F03 "reason" | unblock F03 | status
import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { FEATURES_PATH, loadFeatures, type Feature } from '../tests/support/features';
import { fileHash } from '../evals/lib/hash';

const ROOT = resolve(import.meta.dirname, '..');
const [cmd = 'list', id, ...rest] = process.argv.slice(2);
const features = loadFeatures();
const byId = (x: string) => {
  const f = features.find((y) => y.id === x);
  if (!f) fail(`Unknown feature ${x}`);
  return f!;
};
function fail(msg: string): never {
  console.log(`✗ ${msg}`);
  process.exit(1);
}
const save = () => {
  const raw = JSON.parse(readFileSync(FEATURES_PATH, 'utf8')) as { features: Feature[] };
  raw.features = features;
  writeFileSync(FEATURES_PATH, `${JSON.stringify(raw, null, 2)}\n`);
};
const depsDone = (f: Feature) => f.dependsOn.every((d) => byId(d).status === 'done');
const acceptanceFiles = (fid: string) => readdirSync(join(ROOT, 'tests/acceptance')).filter((n) => n.startsWith(`${fid}.`));
const line = (f: Feature) => `${f.id} [${f.status}] ${f.title}${f.blockedReason ? ` — blocked: ${f.blockedReason}` : ''}`;

function liveEvalProof(): { ok: boolean; why: string } {
  const p = join(ROOT, 'evals/reports/live.json');
  if (!existsSync(p)) return { ok: false, why: 'no evals/reports/live.json (run `npm run eval:live`)' };
  const r = JSON.parse(readFileSync(p, 'utf8')) as { promptsHash: string; goldenHash: string; partial: boolean; summary: { meetsThresholds: boolean } };
  if (r.partial) return { ok: false, why: 'live.json is partial' };
  if (r.promptsHash !== fileHash(join(ROOT, 'src/server/prompts.ts'))) return { ok: false, why: 'prompts changed since the last full live eval' };
  if (r.goldenHash !== fileHash(join(ROOT, 'evals/golden/correction.json'), join(ROOT, 'evals/golden/generation.json'), join(ROOT, 'evals/thresholds.json')))
    return { ok: false, why: 'golden set changed since the last live eval' };
  if (!r.summary.meetsThresholds) return { ok: false, why: 'thresholds not met' };
  return { ok: true, why: 'live evals pass' };
}

switch (cmd) {
  case 'list':
    features.forEach((f) => console.log(line(f)));
    break;
  case 'next': {
    const cur = features.find((f) => f.status === 'in_progress');
    const next = cur ?? features.find((f) => f.status === 'todo' && depsDone(f));
    if (!next) {
      const open = features.filter((f) => f.status !== 'done');
      console.log(open.length === 0 ? 'ALL_DONE' : `NOTHING_READY\n${open.map(line).join('\n')}`);
      break;
    }
    console.log(line(next));
    console.log(`spec: specs/SPEC.md ${next.spec.join(' ')} | files: ${next.files.join(', ')}`);
    console.log(`acceptance: ${acceptanceFiles(next.id).map((n) => `tests/acceptance/${n}`).join(', ') || '(evals: npm run eval:live)'}`);
    if (next.status === 'todo') console.log(`→ npm run feature -- start ${next.id}`);
    break;
  }
  case 'start': {
    const f = byId(id!);
    if (f.status !== 'todo') fail(`${f.id} is ${f.status}`);
    const cur = features.find((x) => x.status === 'in_progress');
    if (cur) fail(`${cur.id} is already in progress; finish or block it first`);
    if (!depsDone(f)) fail(`${f.id} depends on ${f.dependsOn.filter((d) => byId(d).status !== 'done').join(', ')}`);
    f.status = 'in_progress';
    save();
    console.log(`▶ ${f.id} in progress — its acceptance tests are now enforced (expect red).`);
    break;
  }
  case 'done': {
    const f = byId(id!);
    if (f.status !== 'in_progress') fail(`${f.id} is ${f.status}, not in_progress`);
    try {
      execSync('bash scripts/check.sh fast', { cwd: ROOT, stdio: 'inherit' });
    } catch {
      fail(`${f.id} cannot be done: checks are red`);
    }
    if (f.id === 'F09') {
      const proof = liveEvalProof();
      if (!proof.ok) fail(`F09 cannot be done: ${proof.why}`);
    }
    f.status = 'done';
    save();
    console.log(`✓ ${f.id} done. Commit: git add -A && git commit -m "feat(${f.id}): ${f.title}"`);
    break;
  }
  case 'block': {
    const f = byId(id!);
    const reason = rest.join(' ').trim();
    if (!reason) fail('block needs a reason');
    f.status = 'blocked';
    f.blockedReason = reason;
    save();
    console.log(`⏸ ${f.id} blocked: ${reason}`);
    break;
  }
  case 'unblock': {
    const f = byId(id!);
    f.status = 'todo';
    delete f.blockedReason;
    save();
    console.log(`${f.id} back to todo`);
    break;
  }
  case 'status': {
    const open = features.filter((f) => f.status === 'todo' || f.status === 'in_progress');
    console.log(JSON.stringify({ open: open.map((f) => f.id), blocked: features.filter((f) => f.status === 'blocked').map((f) => f.id) }));
    break;
  }
  default:
    fail(`unknown command ${cmd}`);
}
