---
name: implement-feature
description: Implement one backlog feature (F01–F08) test-first against its protected acceptance tests, iterating implement → check → fix until green, then mark it done and commit.
---
# Implement one feature

Input: a feature ID (from `npm run feature -- next`).

1. **Start**: `npm run feature -- start <ID>` (skip if already in_progress).
2. **Read only what you need**: the spec § listed by `next` (use `grep -n "## §" specs/SPEC.md` then read that range), the acceptance file(s), the stub file(s) to replace, `src/shared/contract.ts` if relevant. Path-scoped rules in `.claude/rules/` load automatically.
3. **Red**: `npx vitest run tests/acceptance/<ID>.*` — confirm what fails and why.
4. **Plan in 3–6 bullets** (in your head or a short message): files, functions, edge cases from the spec. Keep exported signatures of stubs.
5. **Implement** the smallest code that satisfies spec + tests. Add focused unit tests next to the code for logic the acceptance tests don't pin (parsers, mappers, edge cases).
6. **Loop** (max 6 rounds):
   - `npx vitest run tests/acceptance/<ID>.* src/<touched files>` → fix the first failure only, re-run.
   - When green: `npm run check:fast`. Red elsewhere? You broke something: fix it, don't touch the test.
   - UI features (F06, F07): also `npx playwright test` once if Chromium is installed (e2e mocks the API); otherwise CI runs it.
7. **Done**: `npm run feature -- done <ID>` (re-runs checks; refuses if red) then `git add -A && git commit -m "feat(<ID>): <title>" && git push origin main`; check CI every ~60 s (max 15 min) and fix if red.
8. **Stuck** (same failure after 3 distinct attempts, or the spec/test looks contradictory): `npm run feature -- block <ID> "<test name>: <precise reason>"`, commit and push, continue with the next ready feature.

Never: edit tests/specs/contracts, `it.skip`, loosen assertions, catch-all `try {} catch {}` to hide errors, call real Gemini from tests.
