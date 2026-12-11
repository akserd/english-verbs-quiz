# Verb Quiz — agent guide

Dark-mode quiz for English verbs (React + Vite + TS, one Netlify Function proxying Gemini Flash-Lite).
Spec: `specs/SPEC.md` (read only the § your feature lists). Backlog: `specs/features.json`.

## How work is done here: spec-driven feedback loop, no vibe coding
1. `npm run feature -- next` → the one feature to work on (spec §, files, acceptance tests).
2. `npm run feature -- start <ID>` → its protected acceptance tests become active (red).
3. Implement the smallest code that makes them green. Add your own unit tests next to the code (`src/**/x.test.ts`).
4. `npm run check:fast` until `ALL GREEN`, then `npm run feature -- done <ID>` and commit `feat(<ID>): …`.
Use the skills: `build-app` (whole backlog, autopilot), `implement-feature` (one feature), `run-evals` (Gemini prompts).

## Commands (all print compact output)
- `npm run check:fast` typecheck + lint + vitest + replay evals · `npm run check` adds build + Playwright e2e
- `npx vitest run tests/acceptance/F03.generation.test.ts` one spec · `npm run eval` replay evals (0 requests)
- `npm run eval:live -- --ids C004,C017` live subset · `npm run eval:live` full live run (≈120 requests)

## Hard rules (enforced by hooks)
- Never edit protected files: `specs/`, `tests/`, `evals/` (golden, reference, lib, cache, run.ts, thresholds), `scripts/`, `.claude/hooks`, contracts
  (`src/shared/contract.ts`, `src/shared/testids.ts`, `src/server/llm/types.ts`), configs. If one is wrong, run
  `npm run feature -- block <ID> "<why>"` and stop: a human decides.
- Never weaken, skip or delete a test or threshold to get green. Push to `main` after each feature (owner's choice); never force-push.
- CI (GitHub Actions: full check incl. e2e) is the source of truth after a push: `gh api "repos/akserd/english-verbs-quiz/actions/runs?per_page=1" --jq '.workflow_runs[0]|{status,conclusion,html_url}'`. Red CI = fix before the next feature.
- Gemini quota is shared (500/day, evals capped by `EVAL_DAILY_BUDGET`): never call Gemini from tests; live evals only via `run-evals`.
- `GEMINI_API_KEY` lives only in `.env` / Netlify env, read only in `netlify/functions` and `evals/run.ts`. Never print it.

## Code map
`src/shared` contracts · `src/server` pure LLM logic (`prompts.ts`, `quiz.ts`, `llm/gemini.ts`) · `netlify/functions/quiz.ts` API ·
`src/client` browser code (`api.ts`, `progress.ts`, components) · `src/App.tsx` UI root · `evals/` golden sets, runner, recordings.

## Token discipline
Read the spec § and the failing test, not whole folders. Re-run only the failing test file while fixing, then `check:fast` once.
Don't paste big outputs; `evals/reports/latest.json` holds details.
