// PROTECTED CONTRACT (see CLAUDE.md). Shared by client, server, tests and evals.
import { z } from 'zod';

export const DirectionSchema = z.enum(['en-fr', 'fr-en']);
export const VerbTypeSchema = z.enum(['regular', 'irregular']);
export const DifficultySchema = z.enum(['easy', 'medium', 'hard']);

export const GenerateRequestSchema = z.object({
  direction: DirectionSchema,
  verbType: VerbTypeSchema,
  difficulty: DifficultySchema,
  avoid: z.array(z.string()).max(50).default([]),
  reviewVerb: z.string().min(1).optional(),
});

export const QuestionSchema = z.object({
  direction: DirectionSchema,
  verbType: VerbTypeSchema,
  difficulty: DifficultySchema,
  /** Infinitive in the source language: "to lie" (en-fr) or "s'allonger" (fr-en). */
  shownVerb: z.string().min(1).max(60),
  /** Natural sentence in the source language using shownVerb in one precise sense. */
  sentence: z.string().min(3).max(240),
  /** Short English gloss of the intended sense. */
  sense: z.string().min(1).max(120),
  /** English base form (phrasal allowed: "give up"). */
  englishBase: z.string().min(1).max(40),
});

export const CorrectRequestSchema = z.object({
  question: QuestionSchema,
  userAnswer: z.string().max(80),
});

export const VerdictSchema = z.enum(['correct', 'accepted_synonym', 'accepted_typo', 'accepted_form', 'incorrect']);

export const VerbFormsSchema = z.object({
  base: z.string().min(1),
  past: z.string().min(1),
  pastParticiple: z.string().min(1),
});

export const CorrectionSchema = z
  .object({
    verdict: VerdictSchema,
    isCorrect: z.boolean(),
    forms: VerbFormsSchema,
    isIrregular: z.boolean(),
    translation: z.string().min(1).max(80),
    explanation: z.string().min(1).max(600),
  })
  .refine((c) => c.isCorrect === (c.verdict !== 'incorrect'), { message: 'isCorrect must equal verdict !== incorrect' });

export const ApiRequestSchema = z.discriminatedUnion('action', [
  GenerateRequestSchema.extend({ action: z.literal('generate') }),
  CorrectRequestSchema.extend({ action: z.literal('correct') }),
]);

export const ApiResponseSchema = z.union([
  z.object({ action: z.literal('generate'), question: QuestionSchema }),
  z.object({ action: z.literal('correct'), correction: CorrectionSchema }),
]);

export const ApiErrorSchema = z.object({ error: z.enum(['bad_request', 'method_not_allowed', 'llm_error', 'config']) });

export type Direction = z.infer<typeof DirectionSchema>;
export type VerbType = z.infer<typeof VerbTypeSchema>;
export type Difficulty = z.infer<typeof DifficultySchema>;
export type GenerateRequest = z.input<typeof GenerateRequestSchema>;
export type Question = z.infer<typeof QuestionSchema>;
export type CorrectRequest = z.infer<typeof CorrectRequestSchema>;
export type Verdict = z.infer<typeof VerdictSchema>;
export type VerbForms = z.infer<typeof VerbFormsSchema>;
export type Correction = z.infer<typeof CorrectionSchema>;
export type ApiRequest = z.input<typeof ApiRequestSchema>;
export type ApiResponse = z.infer<typeof ApiResponseSchema>;
export type ApiError = z.infer<typeof ApiErrorSchema>;

export const PROGRESS_STORAGE_KEY = 'verbquiz.progress.v1';
export const AVOID_RECENT_COUNT = 20;
