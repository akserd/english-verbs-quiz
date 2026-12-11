// Prompts for features F03 (generation) and F04 (correction). Keep the exported signatures.
// The eval cache is keyed by the prompt text, so any prompt change invalidates recorded eval outputs.
import type { CorrectRequest, GenerateRequest } from '../shared/contract';
import { NotImplementedError } from './llm/types';

export interface BuiltPrompt {
  system: string;
  prompt: string;
}

const GENERATION_SYSTEM = `You write vocabulary quiz questions for French speakers learning English verbs.
Return ONE question as JSON only.

Fields:
- shownVerb: the verb's infinitive in the SOURCE language. English source: "to " + englishBase ("to lie", "to give up"). French source: the French infinitive ("s'allonger", "manquer"), never English.
- sentence: one natural sentence in the SOURCE language (any tense) using shownVerb in ONE precise sense, so the context makes the meaning unambiguous. 6-20 words.
- sense: short English gloss of that sense ("to tolerate", "to feel the absence of someone").
- englishBase: English base form of the verb for that sense (phrasal verbs allowed: "give up").

Verb type (of englishBase IN THIS SENSE):
- irregular: past or past participle NOT formed with -ed (go/went/gone, lie/lay/lain, hang/hung, cut/cut, bear/bore/borne).
- regular: past AND past participle formed with -ed (play, miss, decide, attend, pretend). Never pick a verb that is irregular in any common sense (no lie, hang, lay, bear, find, wind...), never a phrasal verb built on an irregular verb.

Difficulty:
- easy: among the ~500 most frequent verbs, everyday literal sense (go, eat, make, want, open, play, work).
- medium: frequency rank ~500-2000 OR a secondary sense of a common verb (run a business, miss someone, bear = tolerate, seek, forbid, borrow, deserve).
- hard: rare verbs, phrasal verbs, figurative senses, false friends for French speakers (slay, stride, cling, get over, put off, pretend, attend, wreak).

Vary your choice: pick an unexpected verb from the allowed set, not the most obvious one.`;

export function buildGenerationPrompt(req: GenerateRequest): BuiltPrompt {
  const source = req.direction === 'en-fr' ? 'English' : 'French';
  const target = req.direction === 'en-fr' ? 'French' : 'English';
  const lines = [
    `Source language (shownVerb and sentence): ${source}. The learner will answer in ${target}.`,
    `Verb type: ${req.verbType}.`,
    `Difficulty: ${req.difficulty}.`,
  ];
  if (req.reviewVerb) {
    lines.push(`englishBase MUST be exactly "${req.reviewVerb}". Write a NEW sentence for it.`);
  } else if (req.avoid && req.avoid.length > 0) {
    lines.push(`Do NOT use these English verbs as englishBase: ${req.avoid.join(', ')}.`);
  }
  return { system: GENERATION_SYSTEM, prompt: lines.join('\n') };
}

export function buildCorrectionPrompt(_req: CorrectRequest): BuiltPrompt {
  throw new NotImplementedError('F04 buildCorrectionPrompt');
}
