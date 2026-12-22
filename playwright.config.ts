import { defineConfig, devices } from "@playwright/test";

/** Runs against the production build, served with the headers of public/_headers. */
export default defineConfig({
  testDir: "e2e",
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 20_000 },
  reporter: "list",
  use: { baseURL: "http://localhost:5185", locale: "fr-FR" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
    { name: "phone", use: { ...devices["Pixel 7"], viewport: { width: 375, height: 740 } } },
  ],
  webServer: { command: "node scripts/serve.mjs", url: "http://localhost:5185", reuseExistingServer: true },
});
