import { describe, expect, it } from 'vitest';
import { GenerateRequestSchema } from '../shared/contract';
import { qManquer } from '../../tests/fakes/fixtures';
import { normVerb, questionJsonSchema, validateGenerated } from './quiz';

const frEn = GenerateRequestSchema.parse({ direction: 'fr-en', verbType: 'regular', difficulty: 'easy' });
const enFr = GenerateRequestSchema.parse({ direction: 'en-fr', verbType: 'regular', difficulty: 'easy' });
const gen = { shownVerb: 'manquer', sentence: 'Tu me manques beaucoup.', sense: 'to feel the absence of someone', englishBase: 'miss' };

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
