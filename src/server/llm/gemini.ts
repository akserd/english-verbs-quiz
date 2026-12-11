// Gemini REST client (feature F02). Keep the exported signature.
import { LlmOutputError, type LlmClient, type LlmRequest } from './types';

export interface GeminiClientOptions {
  apiKey: string;
  model: string;
  /** Injected for tests; defaults to global fetch / the @google/genai SDK. */
  fetchImpl?: typeof fetch;
}

const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

/** Strips an optional ```json fence and parses the JSON text. */
export function parseModelJson(text: string): unknown {
  const trimmed = text.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  const body = fenced?.[1] ?? trimmed;
  try {
    return JSON.parse(body) as unknown;
  } catch {
    throw new LlmOutputError('Model output is not valid JSON', text);
  }
}

interface GenerateContentResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
}

export function createGeminiClient(opts: GeminiClientOptions): LlmClient {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const url = `${BASE_URL}/${encodeURIComponent(opts.model)}:generateContent`;

  return {
    async generateJson(req: LlmRequest): Promise<unknown> {
      const body = {
        systemInstruction: { parts: [{ text: req.system }] },
        contents: [{ role: 'user', parts: [{ text: req.prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseJsonSchema: req.jsonSchema,
          ...(req.temperature !== undefined ? { temperature: req.temperature } : {}),
          // Correction must reason step by step (spec §4): let the model think briefly before the JSON.
          ...(req.kind === 'correct' ? { thinkingConfig: { thinkingLevel: 'low' } } : {}),
        },
      };
      const res = await fetchImpl(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': opts.apiKey },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        throw new Error(`Gemini HTTP ${res.status}`);
      }
      const data = (await res.json()) as GenerateContentResponse;
      const text = data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? '')
        .join('');
      if (!text) throw new LlmOutputError('Gemini returned no candidate text', data);
      return parseModelJson(text);
    },
  };
}
