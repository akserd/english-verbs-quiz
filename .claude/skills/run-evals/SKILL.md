---
name: run-evals
description: Evaluate and tune the Gemini prompts (generation + correction) against the golden sets while protecting the shared 500/day quota. Use for feature F09, after any prompt change, or when asked about eval scores.
---
# Run evals and tune prompts (feature F09)

Golden sets: `evals/golden/correction.json` (102 cases) and `generation.json` (16). Thresholds (`evals/thresholds.json`): critical 100%, ambiguous ≥ 90%, coverage 100%. Recorded outputs live in `evals/cache/` (committed): replay costs 0 requests.

Budget: `EVAL_DAILY_BUDGET` (default 150/day, Pacific reset) out of the 500 shared with the app. A full live run ≈ 120 requests (+ retries). **At most one full live run per day.**

1. `npm run feature -- start F09` (if not started). Check `.env` has `GEMINI_API_KEY`; if missing → `npm run feature -- block F09 "GEMINI_API_KEY missing"` and stop.
2. First baseline: `npm run eval:live` (records everything). Output = one summary line + failing checks (`!!` critical, `~` ambiguous).
3. Triage failures by pattern, not one by one (e.g. "phrasal verbs lose particle", "false friends accepted", "explanation in French"). Details per case: `evals/reports/latest.json`.
4. Fix the prompt in `src/server/prompts.ts` (rules in `.claude/rules/prompts.md`): add a numbered rule or a contrastive example for the pattern. Keep it short. Run `npm run check:fast` (unit/acceptance must stay green).
5. Re-test only the failing ids: `npm run eval:live -- --ids C004,C017,…` (subset ≈ few requests). Iterate 4–5 while budget allows.
6. When the subset passes: full `npm run eval:live` → writes `evals/reports/live.json`. If thresholds met → `npm run feature -- done F09` (it checks live.json matches the current prompt) → commit and push prompts + `evals/cache` + `evals/reports/live.json`.
7. Quota spent (runner prints it) → commit progress, `npm run feature -- block F09 "quota spent, resume tomorrow"`, report scores.

If a golden case itself looks wrong (expected answer debatable), do NOT edit it: list it in your report for the human.
Never: lower thresholds, edit golden/reference files or recordings, special-case golden ids or sentences in the prompt (no test-set leakage: examples in prompts must use other verbs/sentences than the golden set).
