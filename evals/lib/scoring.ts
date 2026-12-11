// PROTECTED. Pure scoring functions for the eval suite (unit-tested in tests/harness).
import irregularRef from '../reference/irregular-verbs.json';
import type { Correction, GenerateRequest, Question, Verdict } from '../../src/shared/contract';

export type Level = 'critical' | 'ambiguous';
export interface Check {
  name: string;
  level: Level;
  pass: boolean;
  detail?: string;
}

export interface CorrectionCase {
  id: string;
  level: Level;
  tags: string[];
  question: Question;
  userAnswer: string;
  expect: {
    verdicts: Verdict[];
    forms?: { base: string[]; past: string[]; pastParticiple: string[] };
    isIrregular?: boolean;
  };
}

export interface GenerationCase {
  id: string;
  level: Level;
  tags?: string[];
  request: GenerateRequest & { avoid: string[] };
}

const IRREGULAR = (irregularRef as { verbs: Record<string, { past: string[]; pastParticiple: string[] }> }).verbs;

export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFC')
    .replace(/[’`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^to /, '');

/** "learned / learnt", "learned, learnt" or "learned or learnt" → ["learned","learnt"]. */
export const variants = (s: string) =>
  s
    .split(/\s*(?:\/|,|\bor\b)\s*/)
    .map(norm)
    .filter(Boolean);

export function formMatches(actual: string, accepted: string[]): boolean {
  const ok = new Set(accepted.map(norm));
  const got = variants(actual);
  return got.length > 0 && got.every((v) => ok.has(v));
}

const EN = new Set('the a an is are was were be been it this that to of in on for with not because means here your you answer correct verb sense context which would should is the and but expected'.split(' '));
const FR = new Set('le la les des est une du pour pas que qui dans avec sur mais votre vous réponse'.split(' '));

export function looksEnglish(text: string): boolean {
  const words = text.toLowerCase().match(/[a-zàâçéèêëîïôûùüÿœ']+/g) ?? [];
  const en = words.filter((w) => EN.has(w)).length;
  const fr = words.filter((w) => FR.has(w)).length;
  return en >= 2 && en > fr;
}

export const isCorrectVerdict = (v: Verdict) => v !== 'incorrect';

export function scoreCorrection(c: CorrectionCase, out: Correction | Error): Check[] {
  if (out instanceof Error) return [{ name: 'output', level: 'critical', pass: false, detail: out.message.slice(0, 120) }];
  const checks: Check[] = [];
  if (c.level === 'critical') {
    checks.push({ name: 'verdict', level: 'critical', pass: c.expect.verdicts.includes(out.verdict), detail: `got ${out.verdict}, want ${c.expect.verdicts.join('|')}` });
  } else {
    const want = isCorrectVerdict(c.expect.verdicts[0]!);
    checks.push({ name: 'isCorrect', level: 'ambiguous', pass: out.isCorrect === want, detail: `got ${out.verdict}, want ${want ? 'accepted' : 'incorrect'}` });
  }
  const f = c.expect.forms;
  if (f) {
    const ok = formMatches(out.forms.base, f.base) && formMatches(out.forms.past, f.past) && formMatches(out.forms.pastParticiple, f.pastParticiple);
    checks.push({ name: 'forms', level: 'critical', pass: ok, detail: `got ${out.forms.base}|${out.forms.past}|${out.forms.pastParticiple}` });
  }
  if (c.expect.isIrregular !== undefined)
    checks.push({ name: 'isIrregular', level: 'critical', pass: out.isIrregular === c.expect.isIrregular, detail: `got ${out.isIrregular}` });
  checks.push({ name: 'englishExplanation', level: 'critical', pass: looksEnglish(out.explanation), detail: out.explanation.slice(0, 80) });
  return checks;
}

const mainVerb = (base: string) => norm(base).split(' ')[0] ?? '';

function inflections(base: string): string[] {
  const b = mainVerb(base);
  const irr = IRREGULAR[b];
  const stem = b.endsWith('e') ? b.slice(0, -1) : b;
  const dbl = b + b.slice(-1);
  return [b, `${b}s`, `${b}es`, `${b}ed`, `${b}d`, `${b}ing`, `${stem}ing`, `${dbl}ed`, `${dbl}ing`, `${b.slice(0, -1)}ies`, `${b.slice(0, -1)}ied`, ...(irr ? [...irr.past, ...irr.pastParticiple] : [])];
}

export function scoreGeneration(c: GenerationCase, out: Question | Error): Check[] {
  if (out instanceof Error) return [{ name: 'output', level: 'critical', pass: false, detail: out.message.slice(0, 120) }];
  const r = c.request;
  const base = mainVerb(out.englishBase);
  const checks: Check[] = [];
  const irregular = base in IRREGULAR;
  checks.push({ name: 'verbType', level: 'critical', pass: r.verbType === 'irregular' ? irregular : !irregular, detail: `${out.englishBase} for ${r.verbType}` });
  const shown = norm(out.shownVerb);
  const dirOk = r.direction === 'en-fr' ? shown.split(' ')[0] === base : shown !== norm(out.englishBase) && !out.shownVerb.toLowerCase().startsWith('to ');
  checks.push({ name: 'direction', level: 'critical', pass: dirOk, detail: `shown "${out.shownVerb}" / base "${out.englishBase}"` });
  if (r.reviewVerb) checks.push({ name: 'reviewVerb', level: 'critical', pass: norm(out.englishBase) === norm(r.reviewVerb), detail: `got ${out.englishBase}` });
  if (r.avoid.length) checks.push({ name: 'avoid', level: 'critical', pass: !r.avoid.map(norm).includes(norm(out.englishBase)), detail: `got ${out.englishBase}` });
  if (r.direction === 'en-fr') {
    const words = new Set(out.sentence.toLowerCase().match(/[a-z']+/g) ?? []);
    checks.push({ name: 'sentenceUsesVerb', level: 'ambiguous', pass: inflections(out.englishBase).some((w) => words.has(w)), detail: out.sentence.slice(0, 80) });
  } else {
    checks.push({ name: 'sentenceIsFrench', level: 'ambiguous', pass: !looksEnglish(out.sentence), detail: out.sentence.slice(0, 80) });
  }
  return checks;
}

export interface CaseResult {
  id: string;
  suite: 'correction' | 'generation';
  status: 'scored' | 'skipped';
  checks: Check[];
  output?: unknown;
}

export interface Summary {
  critical: { pass: number; total: number; rate: number };
  ambiguous: { pass: number; total: number; rate: number };
  coverage: { scored: number; total: number; rate: number };
  meetsThresholds: boolean;
}

export function summarize(results: CaseResult[], t: { critical: number; ambiguous: number; minCoverage: number }): Summary {
  const all = results.flatMap((r) => r.checks);
  const agg = (lvl: Level) => {
    const xs = all.filter((c) => c.level === lvl);
    const pass = xs.filter((c) => c.pass).length;
    return { pass, total: xs.length, rate: xs.length ? pass / xs.length : 1 };
  };
  const scored = results.filter((r) => r.status === 'scored').length;
  const critical = agg('critical');
  const ambiguous = agg('ambiguous');
  const coverage = { scored, total: results.length, rate: results.length ? scored / results.length : 0 };
  return { critical, ambiguous, coverage, meetsThresholds: critical.rate >= t.critical && ambiguous.rate >= t.ambiguous && coverage.rate >= t.minCoverage };
}
