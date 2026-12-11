---
name: build-app
description: Build the whole app autonomously from the backlog (specs/features.json) in a feedback loop until every feature is done and live evals pass. Use when asked to build, continue or finish the app.
---
# Build the app (autopilot)

1. `mkdir -p .claude/state && touch .claude/state/autopilot` — the Stop hook now refuses to stop while features are open (safety valve: 60 iterations).
2. Work on `main`. After each feature commit: `git push origin main`, then check CI (see CLAUDE.md) before the next feature; red CI = fix first. Netlify deploys every push.
3. Loop:
   - `npm run feature -- next`.
     - `ALL_DONE` → go to 4. `NOTHING_READY` → only blocked features remain → go to 4.
   - Run the `implement-feature` skill for that ID (F09 uses the `run-evals` skill instead).
4. `npm run check` (full, with e2e; if Chromium is missing locally, rely on CI). Fix if red (counts as part of the last feature: re-open nothing, just fix and commit `fix: …`).
5. `rm .claude/state/autopilot`. Final report to the human, ≤ 15 lines: features done/blocked (with reason), eval scores from `evals/reports/live.json`, quota used today, anything you were unsure of.

Rules: one feature at a time, commit + push after each `done`, never force-push, never edit protected files, never lower thresholds. If the same failure survives 3 different fix attempts, block the feature with a precise reason and move on to the next ready one.
