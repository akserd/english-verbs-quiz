---
paths:
  - "src/**/*.test.ts"
  - "src/**/*.test.tsx"
  - "netlify/**/*.test.ts"
---
# Your own tests
- Unit tests live next to the code. Use `tests/fakes/fake-llm.ts` (`FakeLlm`) and `tests/fakes/fixtures.ts`; never real network or Gemini.
- Test behaviour, not implementation details. One behaviour per `it`. No snapshots of whole components.
- UI: Testing Library + `data-testid` from `src/shared/testids.ts`. Mock `src/client/api` with `vi.mock`.
- A failing acceptance test means the code is wrong, not the test. If you are sure the spec is contradictory, block the feature.
