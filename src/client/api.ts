// Browser API client (feature F06): the only way the UI talks to the server. Keep the exported signatures.
import {
  ApiResponseSchema,
  type ApiRequest,
  type ApiResponse,
  type Correction,
  type CorrectRequest,
  type GenerateRequest,
  type Question,
} from '../shared/contract';

export class ApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function post(body: ApiRequest): Promise<ApiResponse> {
  let res: Response;
  try {
    res = await fetch('/api/quiz', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  } catch {
    throw new ApiError('Network error');
  }
  if (!res.ok) throw new ApiError(`Server error ${res.status}`);
  let data: unknown;
  try {
    data = await res.json();
  } catch {
    throw new ApiError('Invalid server response');
  }
  const parsed = ApiResponseSchema.safeParse(data);
  if (!parsed.success) throw new ApiError('Invalid server response');
  return parsed.data;
}

export async function fetchQuestion(req: GenerateRequest): Promise<Question> {
  const res = await post({ action: 'generate', ...req });
  if (res.action !== 'generate') throw new ApiError('Unexpected response');
  return res.question;
}

export async function submitAnswer(req: CorrectRequest): Promise<Correction> {
  const res = await post({ action: 'correct', ...req });
  if (res.action !== 'correct') throw new ApiError('Unexpected response');
  return res.correction;
}
