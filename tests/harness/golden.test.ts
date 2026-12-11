import { describe, expect, it } from 'vitest';
import correction from '../../evals/golden/correction.json';
import generation from '../../evals/golden/generation.json';
import { GenerateRequestSchema, QuestionSchema, VerdictSchema } from '../../src/shared/contract';
import type { CorrectionCase, GenerationCase } from '../../evals/lib/scoring';

const cc = correction.cases as CorrectionCase[];
const gc = generation.cases as GenerationCase[];

describe('harness: golden sets are well-formed', () => {
  it('correction: 60-120 cases, unique ids, contract-valid questions and verdicts', () => {
    expect(cc.length).toBeGreaterThanOrEqual(60);
    expect(cc.length).toBeLessThanOrEqual(120);
    expect(new Set(cc.map((c) => c.id)).size).toBe(cc.length);
    for (const c of cc) {
      QuestionSchema.parse(c.question);
      expect(c.expect.verdicts.length).toBeGreaterThan(0);
      c.expect.verdicts.forEach((v) => VerdictSchema.parse(v));
      expect(['critical', 'ambiguous']).toContain(c.level);
      const accepted = c.expect.verdicts.map((v) => v !== 'incorrect');
      expect(new Set(accepted).size, `${c.id} mixes accepted and incorrect verdicts`).toBe(1);
    }
  });

  it('correction covers the tricky categories in both directions', () => {
    const tags = new Set(cc.flatMap((c) => c.tags));
    for (const t of ['phrasal', 'false-friend', 'polysemy', 'rare-irregular', 'synonym', 'typo', 'form', 'injection']) expect(tags).toContain(t);
    expect(cc.filter((c) => c.question.direction === 'fr-en').length).toBeGreaterThanOrEqual(30);
    expect(cc.filter((c) => c.question.direction === 'en-fr').length).toBeGreaterThanOrEqual(30);
  });

  it('generation: every direction × type × difficulty, plus review and avoid', () => {
    expect(new Set(gc.map((c) => c.id)).size).toBe(gc.length);
    gc.forEach((c) => GenerateRequestSchema.parse(c.request));
    const combos = new Set(gc.filter((c) => !c.request.reviewVerb).map((c) => `${c.request.direction}/${c.request.verbType}/${c.request.difficulty}`));
    expect(combos.size).toBe(12);
    expect(gc.some((c) => c.request.reviewVerb)).toBe(true);
    expect(gc.some((c) => c.request.avoid.length > 0)).toBe(true);
  });
});
