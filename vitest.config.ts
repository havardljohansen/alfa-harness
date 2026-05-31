import { defineConfig } from "vitest/config";

// Vitest runs the data-model unit tests under src/. Browser-level E2E lives
// in /e2e and runs via Playwright (`npm run test:e2e`) — exclude that
// directory here so vitest doesn't try to interpret Playwright's test API.
export default defineConfig({
  test: {
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    exclude: ["node_modules", "e2e", ".next", "out"],
  },
});
