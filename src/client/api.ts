// STUB — implemented by feature F06. Keep the exported signatures.
import type { Correction, CorrectRequest, GenerateRequest, Question } from '../shared/contract';

export class ApiError extends Error {}

export async function fetchQuestion(_req: GenerateRequest): Promise<Question> {
  throw new ApiError('NOT_IMPLEMENTED: F06 fetchQuestion');
}

export async function submitAnswer(_req: CorrectRequest): Promise<Correction> {
  throw new ApiError('NOT_IMPLEMENTED: F06 submitAnswer');
}
