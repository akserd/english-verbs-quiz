// STUB — implemented by features F03 (generation) and F04 (correction). Keep the exported signatures.
// The eval cache is keyed by the prompt text, so any prompt change invalidates recorded eval outputs.
import type { CorrectRequest, GenerateRequest } from '../shared/contract';
import { NotImplementedError } from './llm/types';

export interface BuiltPrompt {
  system: string;
  prompt: string;
}

export function buildGenerationPrompt(_req: GenerateRequest): BuiltPrompt {
  throw new NotImplementedError('F03 buildGenerationPrompt');
}

export function buildCorrectionPrompt(_req: CorrectRequest): BuiltPrompt {
  throw new NotImplementedError('F04 buildCorrectionPrompt');
}
