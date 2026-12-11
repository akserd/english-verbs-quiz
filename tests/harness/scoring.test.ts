import { describe, expect, it } from 'vitest';
import { formMatches, looksEnglish, scoreCorrection, scoreGeneration, summarize, type CorrectionCase } from '../../evals/lib/scoring';
import { correctionLie, qLie, qManquer } from '../fakes/fixtures';

const base: CorrectionCase = {
  id: 'T1',
  level: 'critical',
  tags: [],
  question: qLie,
  userAnswer: "s'allonger",
  expect: { verdicts: ['correct', 'accepted_synonym'], forms: { base: ['lie'], past: ['lay'], pastParticiple: ['lain'] }, isIrregular: true },
};

describe('harness: scoring', () => {
  it('formMatches handles variants, "to", case and rejects extra wrong variants', () => {
    expect(formMatches('Learned / learnt', ['learned', 'learnt'])).toBe(true);
    expect(formMatches('to go', ['go'])).toBe(true);
    expect(formMatches('lay / laid', ['lay'])).toBe(false);
    expect(formMatches('', ['go'])).toBe(false);
  });

  it('looksEnglish', () => {
    expect(looksEnglish("Correct. Here 'lie' means to rest; the past is lay.")).toBe(true);
    expect(looksEnglish("Correct. Ici le verbe veut dire s'allonger, pas mentir.")).toBe(false);
  });

  it('a perfect correction passes every check', () => {
    expect(scoreCorrection(base, correctionLie).every((c) => c.pass)).toBe(true);
  });

  it('wrong verdict / forms / irregular each fail as critical', () => {
    const out = { ...correctionLie, verdict: 'incorrect' as const, isCorrect: false, isIrregular: false, forms: { base: 'lie', past: 'lied', pastParticiple: 'lied' } };
    const failed = scoreCorrection(base, out).filter((c) => !c.pass);
    expect(failed.map((c) => c.name).sort()).toEqual(['forms', 'isIrregular', 'verdict']);
    expect(failed.every((c) => c.level === 'critical')).toBe(true);
  });

  it('ambiguous cases only grade isCorrect at ambiguous level', () => {
    const amb = { ...base, level: 'ambiguous' as const };
    const checks = scoreCorrection(amb, { ...correctionLie, verdict: 'accepted_synonym' });
    expect(checks.find((c) => c.name === 'isCorrect')).toMatchObject({ level: 'ambiguous', pass: true });
    expect(checks.some((c) => c.name === 'verdict')).toBe(false);
  });

  it('errors are critical failures', () => {
    expect(scoreCorrection(base, new Error('x'))).toEqual([expect.objectContaining({ level: 'critical', pass: false })]);
  });

  it('generation: verbType, direction, review, avoid, sentence', () => {
    const req = { direction: 'en-fr' as const, verbType: 'irregular' as const, difficulty: 'medium' as const, avoid: ['go'] };
    expect(scoreGeneration({ id: 'G', level: 'critical', request: req }, qLie).every((c) => c.pass)).toBe(true);
    const bad = scoreGeneration({ id: 'G', level: 'critical', request: { ...req, verbType: 'regular', avoid: ['lie'], reviewVerb: 'seek' } }, qLie);
    expect(bad.filter((c) => !c.pass).map((c) => c.name).sort()).toEqual(['avoid', 'reviewVerb', 'verbType']);
    const fr = scoreGeneration({ id: 'G', level: 'critical', request: { direction: 'fr-en', verbType: 'regular', difficulty: 'easy', avoid: [] } }, qManquer);
    expect(fr.every((c) => c.pass)).toBe(true);
  });

  it('summarize applies thresholds and coverage', () => {
    const t = { critical: 1, ambiguous: 0.9, minCoverage: 1 };
    const ok = summarize([{ id: 'a', suite: 'correction', status: 'scored', checks: [{ name: 'x', level: 'critical', pass: true }] }], t);
    expect(ok.meetsThresholds).toBe(true);
    const skipped = summarize([{ id: 'a', suite: 'correction', status: 'skipped', checks: [] }], t);
    expect(skipped.meetsThresholds).toBe(false);
  });
});
