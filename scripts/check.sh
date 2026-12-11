#!/usr/bin/env bash
# PROTECTED. The single feedback command of the loop. Token-lean: prints one line per green step,
# and only the tail of the first failing step. Usage: bash scripts/check.sh [fast|full]
set -uo pipefail
MODE="${1:-fast}"
cd "$(dirname "$0")/.."
mkdir -p .claude/state
TMP="$(mktemp)"
trap 'rm -f "$TMP"' EXIT

steps=("typecheck:npx tsc --noEmit" "lint:npx eslint . --max-warnings 0" "tests:npx vitest run" "evals(replay):npx tsx evals/run.ts")
if [ "$MODE" = "full" ]; then
  steps+=("build:npx vite build --logLevel error" "e2e:npx playwright test")
fi

for s in "${steps[@]}"; do
  name="${s%%:*}"; cmd="${s#*:}"
  if eval "$cmd" >"$TMP" 2>&1; then
    extra=""
    [ "$name" = "tests" ] && extra=" ($(grep -Eo 'Tests +[^(]*' "$TMP" | tail -1 | sed 's/ \+/ /g'))"
    [ "$name" = "evals(replay)" ] && extra=" ($(tail -1 "$TMP" | cut -c1-160))"
    echo "✓ $name$extra"
  else
    echo "✗ $name — $cmd"
    # Most useful lines first: errors / failures, capped.
    grep -E "error|Error|FAIL|✗|×|!!|AssertionError|expected|Expected|Received|at .*\.(ts|tsx):[0-9]+" "$TMP" | grep -v node_modules | head -40
    echo "--- tail ---"; tail -15 "$TMP"
    echo "{\"ok\":false,\"step\":\"$name\",\"at\":\"$(date -u +%FT%TZ)\"}" > .claude/state/last-check.json
    exit 1
  fi
done
echo "{\"ok\":true,\"mode\":\"$MODE\",\"tree\":\"$(git ls-files -m -o --exclude-standard | xargs -r cat 2>/dev/null | sha1sum | cut -c1-12)\",\"at\":\"$(date -u +%FT%TZ)\"}" > .claude/state/last-check.json
echo "ALL GREEN ($MODE)"
