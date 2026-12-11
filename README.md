# English Verbs Quiz

Dark-mode quiz to practise English verbs in context (EN→FR / FR→EN, regular / irregular, 3 levels). Gemini Flash-Lite generates each question and corrects the answer. Hosted on Netlify.

**Status: harness only.** The app is built by Claude Code in an autonomous, test-driven loop (see `CLAUDE.md`).

## Setup
```bash
npm install
npx playwright install chromium
cp .env.example .env   # set GEMINI_API_KEY (used by live evals; the deployed app uses the Netlify env var)
npm run check:fast     # must print ALL GREEN
```
Hooks need Node ≥ 22 and bash (macOS/Linux, or Git Bash on Windows).

## Launch the autonomous build
In Claude Code at the repo root: `/build-app` (or "build the app with the build-app skill").

## The harness
| Piece | Where | Role |
|---|---|---|
| Spec | `specs/SPEC.md` | Single source of truth, by section |
| Backlog | `specs/features.json` + `npm run feature` | Ordered features, state machine (todo → in_progress → done/blocked) |
| Contracts | `src/shared/contract.ts`, `testids.ts`, `src/server/llm/types.ts` | zod schemas, UI test ids, LLM interface |
| Acceptance tests | `tests/acceptance/F*.test.ts(x)`, `tests/e2e` | Protected, activated when a feature starts |
| Evals | `evals/` | 102 correction + 16 generation golden cases, record/replay cache, quota guard, thresholds |
| Feedback | `npm run check:fast` / `npm run check` | Compact typecheck + lint + tests + evals (+ build + e2e) |
| Hooks | `.claude/hooks` | Protect tests/specs, lint+typecheck after each edit, Stop gate = stop condition |
| Skills | `.claude/skills` | `build-app`, `implement-feature`, `run-evals` |
| Rules | `.claude/rules` | Path-scoped rules for prompts, server, frontend, tests |

**Stop condition**: every feature `done` (or `blocked` with a reason) + `npm run check` green + `evals/reports/live.json` meeting thresholds for the current prompt (critical 100%, ambiguous ≥ 90%). Safety valve: 60 loop iterations.

To change a protected file yourself, create an empty `.harness-unlocked` file at the root (git-ignored), edit, then delete it.
