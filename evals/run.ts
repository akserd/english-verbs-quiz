// PROTECTED. Eval runner.
//   npm run eval                         replay recorded outputs (0 Gemini requests). Default in the loop.
//   npm run eval:live -- --ids C004,C017 live on a subset (uses quota, records outputs)
//   npm run eval:live                    full live run → evals/reports/live.json (stop criterion of F09)
// Flags: --suite correction|generation  --ids a,b  --fresh (re-sample even if recorded)  --verbose
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { cachingClient } from './lib/cache';
import { fileHash } from './lib/hash';
import { Quota } from './lib/quota';
import { scoreCorrection, scoreGeneration, summarize, type CaseResult, type CorrectionCase, type GenerationCase } from './lib/scoring';
import { isFeatureActive } from '../tests/support/features';
import { correctAnswer, generateQuestion } from '../src/server/quiz';
import { createGeminiClient } from '../src/server/llm/gemini';

const ROOT = resolve(import.meta.dirname, '..');
const p = (...x: string[]) => join(ROOT, ...x);
const { values: a } = parseArgs({
  options: { live: { type: 'boolean' }, fresh: { type: 'boolean' }, ids: { type: 'string' }, suite: { type: 'string' }, verbose: { type: 'boolean' } },
});
const live = !!a.live;
if (existsSync(p('.env'))) process.loadEnvFile(p('.env'));
const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const thresholds = JSON.parse(readFileSync(p('evals/thresholds.json'), 'utf8')) as { critical: number; ambiguous: number; minCoverage: number };
const ids = a.ids ? new Set(a.ids.split(',').map((s) => s.trim())) : null;
const pick = <T extends { id: string }>(xs: T[]) => (ids ? xs.filter((x) => ids.has(x.id)) : xs);

const correctionCases = pick((JSON.parse(readFileSync(p('evals/golden/correction.json'), 'utf8')) as { cases: CorrectionCase[] }).cases);
const generationCases = pick((JSON.parse(readFileSync(p('evals/golden/generation.json'), 'utf8')) as { cases: GenerationCase[] }).cases);

const suites = { generation: a.suite !== 'correction' && isFeatureActive('F03'), correction: a.suite !== 'generation' && isFeatureActive('F04') };
if (!suites.generation && !suites.correction) {
  console.log('EVAL skipped: F03/F04 not started (nothing to evaluate yet).');
  process.exit(0);
}

let liveCalls = 0;
const quota = new Quota(p('.quota/usage.json'), Number(process.env.EVAL_DAILY_BUDGET || 150));
let liveClient;
if (live) {
  if (!isFeatureActive('F02')) throw new Error('Live evals need F02 (Gemini client).');
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.log('EVAL live impossible: GEMINI_API_KEY missing in .env. Mark F09 blocked and ask the human.');
    process.exit(2);
  }
  liveClient = createGeminiClient({ apiKey, model });
  console.log(`EVAL live: quota left today ${quota.remaining()}/${quota.budget}`);
}
const llm = cachingClient({
  dir: p('evals/cache'),
  model,
  live: liveClient,
  quota,
  fresh: !!a.fresh,
  minIntervalMs: Math.ceil(60_000 / Number(process.env.EVAL_RPM || 10)),
  onLiveCall: () => liveCalls++,
});

const results: CaseResult[] = [];
let quotaHit = false;
async function run<C extends { id: string }, O>(suite: CaseResult['suite'], cases: C[], call: (c: C) => Promise<O>, score: (c: C, o: O | Error) => CaseResult['checks']) {
  for (const c of cases) {
    if (quotaHit) {
      results.push({ id: c.id, suite, status: 'skipped', checks: [] });
      continue;
    }
    const before = { ...llm.stats };
    try {
      const out = await call(c);
      results.push({ id: c.id, suite, status: 'scored', checks: score(c, out), output: out });
    } catch (e) {
      const err = e as Error;
      if (llm.stats.quotaHits > before.quotaHits) {
        console.log(`Eval quota spent (${quota.used()}/${quota.budget} today, Pacific). Stop live evals until tomorrow.`);
        quotaHit = true;
        results.push({ id: c.id, suite, status: 'skipped', checks: [] });
      } else if (llm.stats.misses > before.misses) {
        results.push({ id: c.id, suite, status: 'skipped', checks: [] });
      } else {
        results.push({ id: c.id, suite, status: 'scored', checks: score(c, err) });
      }
    }
  }
}

if (suites.generation) await run('generation', generationCases, (c) => generateQuestion(llm, c.request), scoreGeneration);
if (suites.correction) await run('correction', correctionCases, (c) => correctAnswer(llm, { question: c.question, userAnswer: c.userAnswer }), scoreCorrection);

const summary = summarize(results, thresholds);
const pct = (r: number) => `${Math.round(r * 1000) / 10}%`;
const failed = results.flatMap((r) => r.checks.filter((c) => !c.pass).map((c) => `${r.id} ${c.level === 'critical' ? '!!' : '~'} ${c.name}: ${c.detail ?? ''}`));
const replayOk = summary.critical.rate >= thresholds.critical && summary.ambiguous.rate >= thresholds.ambiguous;
const ok = live && !ids ? summary.meetsThresholds : replayOk;

const report = {
  at: new Date().toISOString(),
  mode: live ? 'live' : 'replay',
  model,
  partial: !!ids || !suites.generation || !suites.correction,
  promptsHash: fileHash(p('src/server/prompts.ts')),
  goldenHash: fileHash(p('evals/golden/correction.json'), p('evals/golden/generation.json'), p('evals/thresholds.json')),
  liveCalls,
  summary,
  results,
};
mkdirSync(p('evals/reports'), { recursive: true });
writeFileSync(p('evals/reports/latest.json'), JSON.stringify(report, null, 1));
if (live && !report.partial) writeFileSync(p('evals/reports/live.json'), JSON.stringify(report, null, 1));

console.log(
  `EVAL ${report.mode}${report.partial ? ' (partial)' : ''} | critical ${summary.critical.pass}/${summary.critical.total} ${pct(summary.critical.rate)} (need ${pct(thresholds.critical)}) | ambiguous ${summary.ambiguous.pass}/${summary.ambiguous.total} ${pct(summary.ambiguous.rate)} (need ${pct(thresholds.ambiguous)}) | coverage ${summary.coverage.scored}/${summary.coverage.total} | live calls ${liveCalls} → ${ok ? 'PASS' : 'FAIL'}`,
);
const shown = a.verbose ? failed : failed.slice(0, 25);
for (const f of shown) console.log(f);
if (failed.length > shown.length) console.log(`… ${failed.length - shown.length} more in evals/reports/latest.json`);
process.exit(ok ? 0 : 1);
