---
paths:
  - "netlify/**"
  - "src/server/llm/**"
---
# Server rules
- `netlify/functions/quiz.ts` (Functions v2: `(req: Request) => Response`, `config.path = '/api/quiz'`) is the only place that reads `process.env.GEMINI_API_KEY` / `GEMINI_MODEL`.
- Validate every request body with `ApiRequestSchema`; map errors exactly as spec §5. Never return raw LLM text, stack traces or the key.
- Gemini client: REST `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`, key in `x-goog-api-key` header, `generationConfig.responseMimeType = application/json` + `responseJsonSchema`. Use the injected `fetchImpl` (default global fetch). No SDK needed.
