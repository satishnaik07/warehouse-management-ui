import { defineConfig, devices } from "@playwright/test";

// The UI and API must already be running. This config deliberately has no `webServer`.
const baseURL = process.env.UI_BASE_URL || process.env.BASE_URL || "http://127.0.0.1:5173";

export default defineConfig({
  testDir: "./tests",
  // Tests share one warehouse, so they run one at a time.
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  reporter: [
    ["list"],
    ["json", { outputFile: process.env.PLAYWRIGHT_JSON_OUTPUT_FILE || "test-results/results.json" }],
  ],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
