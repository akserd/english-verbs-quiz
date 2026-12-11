# Verb Quiz — product spec (source of truth)

Read only the section(s) your current feature points to (`specs/features.json` → `spec`).

## §1 Product
Dark-mode web quiz to practise English verbs. The user picks a **direction** (`en-fr`: shown English verb, types French; `fr-en`: shown French verb, types English), a **verb type** (`regular` | `irregular`) and a **difficulty** (`easy` | `medium` | `hard`). The app shows one verb **in a context sentence** (the meaning depends on context). The user types **only the translation of the verb** (infinitive / base form). The app then shows the correction.
No verb list is stored: Gemini generates every question.

## §2 Architecture
- React + Vite + TypeScript SPA (`src/client`, `src/App.tsx`), dark mode only.
- One Netlify Function `netlify/functions/quiz.ts` at `POST /api/quiz`, the only place that holds `GEMINI_API_KEY`. The browser never calls Gemini.
- Server logic lives in `src/server` (pure, dependency-injected `LlmClient`) so it is unit-testable and reused by the evals.
- Contracts: `src/shared/contract.ts` (zod). Do not change a contract without a human.
- Model: `GEMINI_MODEL` env (default `gemini-3.5-flash-lite`), JSON output with response schema, temperature ≤ 0.4 for correction.

## §3 Generation (LLM call 1) — `generateQuestion(llm, GenerateRequest) → Question`
- Returns a `Question` (see contract). `shownVerb` is the infinitive in the source language (`to lie` / `s'allonger`); `sentence` is a natural sentence **in the source language** that uses that verb (any tense) in **one precise sense**; `sense` is a short English gloss of that sense; `englishBase` is the English base form (phrasal verbs allowed: `give up`).
- `verbType` must be honoured: irregular = past or past participle is not formed with -ed (e.g. go, lie/lay/lain, lay/laid, hang/hung). Regular = both formed with -ed.
- Difficulty, defined in the prompt with examples:
  - easy: ~500 most frequent verbs, everyday literal sense (go, eat, make, want, open).
  - medium: frequency rank ~500–2000 **or** a secondary sense of a common verb (run a business, miss someone, bear = tolerate, seek, forbid).
  - hard: rare verbs, phrasal verbs, figurative senses, false friends (slay, stride, cling, get over, put off, pretend, attend).
- `avoid: string[]` (recently seen English bases) must not be returned. `reviewVerb` (review mode) forces `englishBase` = that verb, new sentence.
- Output is validated with `QuestionSchema`; on invalid JSON/schema → retry once, then throw `LlmOutputError`.

## §4 Correction (LLM call 2) — `correctAnswer(llm, CorrectRequest) → Correction`
The prompt must make the model reason **step by step internally** then output only the JSON:
1. Identify the intended sense of `shownVerb` in `sentence`.
2. List the acceptable translations of that sense in the target language.
3. Compare the user answer (trim, case-insensitive, optional leading `to `, French reflexive `se/s'` optional when the meaning is kept).
4. Decide the `verdict`:
   - `correct`: an expected translation.
   - `accepted_synonym`: a valid translation for this sense, not the most expected one.
   - `accepted_typo`: the right word with a small typo (≤ 2 edits, or missing/wrong French accent).
   - `accepted_form`: the right verb but conjugated (`went` for `go`).
   - `incorrect`: wrong sense (false friend, other meaning of a polysemous verb), wrong verb, nonsense, empty.
   `isCorrect` = verdict ≠ `incorrect`.
5. `forms` = base / past / pastParticiple of **the English verb of the question**: for `en-fr` the shown verb; for `fr-en` the user's verb if accepted, otherwise the expected one. Variants joined with ` / ` (`learned / learnt`). Phrasal verbs keep their particle (`gave up`).
6. `isIrregular` for that English verb in this sense (`hang` = execute → regular).
7. `translation` = best translation of the shown verb in this context, in the target language.
8. `explanation` in **English**, ≤ 3 sentences, pedagogical: why it is right/wrong; for typos/synonyms/forms say what the expected answer is.
Validation and retry: as §3.

## §5 API — `POST /api/quiz`
Body = `ApiRequest` (`{action:'generate', ...GenerateRequest}` | `{action:'correct', ...CorrectRequest}`). Responses: `200 ApiResponse`; `400 {error:'bad_request'}` on invalid body; `405` for non-POST; `502 {error:'llm_error'}` when the LLM fails after retry; `500 {error:'config'}` when the key is missing. Never echo the key or the raw LLM text.

## §6 Quiz UI (testids are part of the contract, see `src/shared/testids.ts`)
- Settings: direction, verb type, difficulty selects + Start. Defaults: `en-fr`, `irregular`, `easy`.
- Question card: shown verb (bold), sentence, input (autofocus), Submit (Enter submits). Loading state while waiting. Error state with Retry.
- Correction panel: verdict badge (Correct / Accepted / Incorrect), the user answer, translation, a forms table (base, past, past participle), explanation, Next button (Enter goes next).
- Dark mode only, readable contrast, mobile friendly (≥ 360px).

## §7 Progress (localStorage key `verbquiz.progress.v1`)
- Per English base verb: `seen`, `success`, `fail`, `lastResult`, `lastSeenAt`.
- Stats panel: total seen, success rate, list of failed verbs (fail > 0 and lastResult = fail).
- Recently seen verbs (last 20) are sent as `avoid` on generation.
- Corrupted storage → reset silently to empty.

## §8 Review mode
A "Review mistakes" button (disabled when there are none) starts a session that cycles through failed verbs, each one a generation call with `reviewVerb`. A success in review sets `lastResult = success` (it leaves the failed list).

## §9 Quality gates
Code: typecheck, lint, all unit + acceptance + e2e tests green. Evals (live Gemini): 100% critical, ≥ 90% ambiguous, see `evals/thresholds.json`.
