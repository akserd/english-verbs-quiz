import { describe, expect, it } from 'vitest';
import { GenerateRequestSchema } from '../shared/contract';
import { qManquer } from '../../tests/fakes/fixtures';
import { isEdForm, normVerb, questionJsonSchema, reconcileVerdict, validateGenerated } from './quiz';
import { correctionLie } from '../../tests/fakes/fixtures';

const frEn = GenerateRequestSchema.parse({ direction: 'fr-en', verbType: 'regular', difficulty: 'easy' });
const enFr = GenerateRequestSchema.parse({ direction: 'en-fr', verbType: 'regular', difficulty: 'easy' });
const gen = { shownVerb: 'manquer', sentence: 'Tu me manques beaucoup.', verbInSentence: 'manques', sense: 'to feel the absence of someone', englishBase: 'miss', past: 'missed', pastParticiple: 'missed' };

describe('normVerb', () => {
  it('strips "to", case and extra spaces', () => expect(normVerb('  To  Give Up ')).toBe('give up'));
});

describe('validateGenerated', () => {
  it('accepts a French shown verb for fr-en', () => expect(validateGenerated(gen, frEn)).toEqual(qManquer));
  it('rejects an English shown verb for fr-en', () => expect(() => validateGenerated({ ...gen, shownVerb: 'to miss' }, frEn)).toThrow());
  it('rejects an en-fr shown verb that is not the English base', () =>
    expect(() => validateGenerated({ ...gen, shownVerb: 'to lack' }, enFr)).toThrow());
  it('accepts a phrasal verb shown with "to" for en-fr', () =>
    expect(validateGenerated({ ...gen, shownVerb: 'to give up', englishBase: 'give up' }, enFr).englishBase).toBe('give up'));
});

describe('questionJsonSchema', () => {
  it('is an object schema requiring the generated fields', () =>
    expect(questionJsonSchema.required).toEqual(expect.arrayContaining(['shownVerb', 'sentence', 'sense', 'englishBase'])));
});

describe('reconcileVerdict', () => {
  const base = { ...correctionLie, translation: "s'allonger" };
  it('upgrades a synonym verdict when the answer is the best translation', () =>
    expect(reconcileVerdict({ ...base, verdict: 'accepted_synonym' }, 'Allonger')).toMatchObject({ verdict: 'correct', isCorrect: true }));
  it('keeps the verdict when the answer differs from the translation', () =>
    expect(reconcileVerdict({ ...base, verdict: 'accepted_synonym' }, 'se coucher').verdict).toBe('accepted_synonym'));
  it('keeps typo verdicts', () => expect(reconcileVerdict({ ...base, verdict: 'accepted_typo' }, "s'allonger").verdict).toBe('accepted_typo'));
});

describe('validateGenerated self-checks', () => {
  const irr = GenerateRequestSchema.parse({ direction: 'fr-en', verbType: 'irregular', difficulty: 'easy' });
  it('rejects a regular verb when irregular was asked', () => expect(() => validateGenerated(gen, irr)).toThrow(/verb type/));
  it('accepts an irregular verb when irregular was asked', () =>
    expect(validateGenerated({ ...gen, shownVerb: 'aller', sentence: 'Je vais au marché.', verbInSentence: 'vais', englishBase: 'go', past: 'went', pastParticiple: 'gone' }, irr).englishBase).toBe('go'));
  it('rejects a sentence that does not contain the shown verb', () =>
    expect(() => validateGenerated({ ...gen, sentence: 'Je supporte ce bruit.', verbInSentence: 'ressens' }, frEn)).toThrow(/sentence/));
  it('treats "learned / learnt" as not purely regular', () => expect(isEdForm('learned / learnt')).toBe(false));
  it('treats a phrasal -ed form as regular', () => expect(isEdForm('looked after')).toBe(true));
});
