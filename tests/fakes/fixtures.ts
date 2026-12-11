import type { Correction, Question } from '../../src/shared/contract';

export const qLie: Question = {
  direction: 'en-fr',
  verbType: 'irregular',
  difficulty: 'medium',
  shownVerb: 'to lie',
  sentence: 'She lay on the beach all afternoon.',
  sense: 'to be in a horizontal resting position',
  englishBase: 'lie',
};

export const qManquer: Question = {
  direction: 'fr-en',
  verbType: 'regular',
  difficulty: 'easy',
  shownVerb: 'manquer',
  sentence: 'Tu me manques beaucoup.',
  sense: 'to feel the absence of someone',
  englishBase: 'miss',
};

export const correctionLie: Correction = {
  verdict: 'correct',
  isCorrect: true,
  forms: { base: 'lie', past: 'lay', pastParticiple: 'lain' },
  isIrregular: true,
  translation: "s'allonger",
  explanation: "Correct. Here 'lie' means to rest horizontally (lie, lay, lain).",
};

export const correctionWrong: Correction = {
  verdict: 'incorrect',
  isCorrect: false,
  forms: { base: 'miss', past: 'missed', pastParticiple: 'missed' },
  isIrregular: false,
  translation: 'miss',
  explanation: "Incorrect. 'Tu me manques' means 'I miss you'; the expected verb is 'miss'.",
};
