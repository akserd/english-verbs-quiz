// Quiz logic for features F03 (generation) and F04 (correction). Keep the exported signatures.
import { z } from 'zod';
import {
  CorrectionSchema,
  CorrectRequestSchema,
  GenerateRequestSchema,
  QuestionSchema,
  type Correction,
  type CorrectRequest,
  type GenerateRequest,
  type Question,
} from '../shared/contract';
import { buildCorrectionPrompt, buildGenerationPrompt } from './prompts';
import { LlmOutputError, type LlmClient, type LlmRequest } from './llm/types';

const MAX_ATTEMPTS = 2;

/** Lower-cased, trimmed, without a leading "to ", single spaces. */
export const normVerb = (s: string) =>
  s.toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim().replace(/^to /, '');

/** Calls the LLM, validates with `parse`, retries once, then throws LlmOutputError. */
async function callValidated<T>(llm: LlmClient, req: LlmRequest, parse: (raw: unknown) => T): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      return parse(await llm.generateJson(req));
    } catch (err) {
      lastError = err;
    }
  }
  const msg = lastError instanceof Error ? lastError.message : String(lastError);
  throw new LlmOutputError(`LLM output invalid after ${MAX_ATTEMPTS} attempts: ${msg.slice(0, 200)}`);
}

// The model also returns self-check fields (not part of Question) that code verifies, then drops.
// They are required in the schema sent to Gemini, optional when parsing (older recordings/fakes lack them).
const SelfCheck = {
  /** shownVerb exactly as conjugated in the sentence ("lay", "manques"). */
  verbInSentence: z.string().min(1).max(60),
  /** English past and past participle of englishBase in this sense. */
  past: z.string().min(1).max(60),
  pastParticiple: z.string().min(1).max(60),
};
const q = QuestionSchema.shape;
const GeneratedSchema = z.object({
  shownVerb: q.shownVerb,
  sentence: q.sentence,
  verbInSentence: SelfCheck.verbInSentence.optional(),
  sense: q.sense,
  englishBase: q.englishBase,
  past: SelfCheck.past.optional(),
  pastParticiple: SelfCheck.pastParticiple.optional(),
});

export const questionJsonSchema = z.toJSONSchema(
  z.object({
    shownVerb: q.shownVerb,
    sentence: q.sentence,
    verbInSentence: SelfCheck.verbInSentence,
    sense: q.sense,
    englishBase: q.englishBase,
    past: SelfCheck.past,
    pastParticiple: SelfCheck.pastParticiple,
  }),
) as Record<string, unknown>;

/** True when every variant of the form ("learned / learnt", "gave up") is built with -ed on the main verb. */
export const isEdForm = (form: string) =>
  form
    .split(/\s*(?:\/|,|\bor\b)\s*/)
    .map((v) => normVerb(v).split(' ')[0] ?? '')
    .filter(Boolean)
    .every((w) => w.endsWith('ed'));

/** Checks model output against the request; returns the Question with forced settings. */
export function validateGenerated(raw: unknown, req: z.infer<typeof GenerateRequestSchema>): Question {
  const { verbInSentence, past, pastParticiple, ...g } = GeneratedSchema.parse(raw);
  const base = normVerb(g.englishBase);
  if (req.reviewVerb && base !== normVerb(req.reviewVerb)) throw new Error(`review verb not honoured: ${g.englishBase}`);
  if (!req.reviewVerb && req.avoid.map(normVerb).includes(base)) throw new Error(`avoided verb returned: ${g.englishBase}`);
  const shown = normVerb(g.shownVerb);
  if (req.direction === 'en-fr' && shown.split(' ')[0] !== base.split(' ')[0])
    throw new Error(`shownVerb "${g.shownVerb}" does not match englishBase "${g.englishBase}"`);
  if (req.direction === 'fr-en' && (g.shownVerb.trim().toLowerCase().startsWith('to ') || shown === base))
    throw new Error(`shownVerb "${g.shownVerb}" is not French`);
  const lower = (t: string) => t.toLowerCase().replace(/[’`]/g, "'");
  if (verbInSentence !== undefined && !lower(g.sentence).includes(lower(verbInSentence).trim()))
    throw new Error(`sentence does not contain the shown verb form "${verbInSentence}"`);
  if (!req.reviewVerb && past !== undefined && pastParticiple !== undefined) {
    const regular = isEdForm(past) && isEdForm(pastParticiple);
    if (regular !== (req.verbType === 'regular')) throw new Error(`verb type not honoured: ${g.englishBase} (${past}, ${pastParticiple})`);
  }
  return { direction: req.direction, verbType: req.verbType, difficulty: req.difficulty, ...g };
}

export async function generateQuestion(llm: LlmClient, req: GenerateRequest): Promise<Question> {
  const r = GenerateRequestSchema.parse(req);
  const { system, prompt } = buildGenerationPrompt(r);
  return callValidated(llm, { kind: 'generate', system, prompt, jsonSchema: questionJsonSchema, temperature: 1 }, (raw) =>
    validateGenerated(raw, r),
  );
}

export const correctionJsonSchema = z.toJSONSchema(z.object(CorrectionSchema.shape)) as Record<string, unknown>;

/** Answer normalised for comparison: case, spaces, leading "to ", French reflexive pronoun. */
export const normAnswer = (s: string) =>
  normVerb(s)
    .replace(/^(?:se |s')/, '')
    .trim();

/**
 * Consistency guard: when the learner typed exactly the model's own best translation,
 * the verdict is "correct" (spec §4: an expected translation), whatever label the model picked.
 */
export function reconcileVerdict(c: Correction, userAnswer: string): Correction {
  const same = normAnswer(userAnswer) !== '' && normAnswer(userAnswer) === normAnswer(c.translation);
  if (!same || c.verdict === 'correct' || c.verdict === 'accepted_typo' || c.verdict === 'accepted_form') return c;
  return { ...c, verdict: 'correct', isCorrect: true };
}

export async function correctAnswer(llm: LlmClient, req: CorrectRequest): Promise<Correction> {
  const r = CorrectRequestSchema.parse(req);
  const { system, prompt } = buildCorrectionPrompt(r);
  return callValidated(llm, { kind: 'correct', system, prompt, jsonSchema: correctionJsonSchema, temperature: 0 }, (raw) =>
    reconcileVerdict(CorrectionSchema.parse(raw), r.userAnswer),
  );
}
