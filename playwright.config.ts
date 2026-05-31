import { defineConfig, devices } from "@playwright/test";

// Browser-level visual/structure tests for the modules page. Runs against a
// real Chromium so the assertions catch what's actually rendered to the DOM,
// not what we think should render.
//
// Single browser only — cross-browser coverage is not a goal here.

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  // Auto-start the dev server. `reuseExistingServer` lets local runs piggyback
  // on an already-running dev session — no double-boot, no port conflicts.
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    timeout: 120_000,
    reuseExistingServer: true,
    stdout: "ignore",
    stderr: "pipe",
  },
});
