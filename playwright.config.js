import { defineConfig, devices } from "@playwright/test";

// E2E tests run against YOUR local Foundry (the license is personal, so they do not run in CI).
// Copy .env.example to .env, start Foundry with a test world and this module enabled, then: npm run test:e2e
try {
  process.loadEnvFile?.(".env");
} catch {
  // no .env: tests that need Foundry skip themselves
}

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.FOUNDRY_URL || "http://localhost:30000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
  ],
});
