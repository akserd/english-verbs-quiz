// STUB — implemented by features F03 and F04. Keep the exported signatures.
import type { Correction, CorrectRequest, GenerateRequest, Question } from '../shared/contract';
import { NotImplementedError, type LlmClient } from './llm/types';

export async function generateQuestion(_llm: LlmClient, _req: GenerateRequest): Promise<Question> {
  throw new NotImplementedError('F03 generateQuestion');
}

export async function correctAnswer(_llm: LlmClient, _req: CorrectRequest): Promise<Correction> {
  throw new NotImplementedError('F04 correctAnswer');
}
