import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Two projects: "unit" (tests Claude writes next to the code) and
// "acceptance" (protected, feature-gated specs in tests/acceptance + harness self-tests).
export default defineConfig({
  plugins: [react()],
  test: {
    reporters: process.env.CI_VERBOSE ? ['default'] : ['dot'],
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['src/**/*.test.{ts,tsx}', 'netlify/**/*.test.ts', 'evals/**/*.test.ts'],
          environment: 'jsdom',
        },
      },
      {
        extends: true,
        test: {
          name: 'acceptance',
          include: ['tests/acceptance/**/*.test.{ts,tsx}', 'tests/harness/**/*.test.ts'],
          environment: 'jsdom',
          setupFiles: ['tests/support/setup.ts'],
        },
      },
    ],
  },
});
