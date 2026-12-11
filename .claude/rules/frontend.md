---
paths:
  - "src/App.tsx"
  - "src/client/**"
  - "index.html"
---
# Frontend rules
- Dark mode only (dark background, light text, WCAG AA contrast). Plain CSS in `src/client/styles.css` (no UI framework, no CSS-in-JS lib).
- Every element listed in `src/shared/testids.ts` must carry that `data-testid`. Native `<select>`, `<input>`, `<button>` for accessibility.
- Browser code calls only `/api/quiz` through `src/client/api.ts`; it never imports `src/server/**` or reads env secrets.
- Progress only through `createProgressStore(localStorage)`. Keep components small; no global state library.
- Works at 360px width without horizontal scroll.
