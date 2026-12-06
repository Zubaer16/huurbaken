import { defineConfig } from "@playwright/test";

const url = "http://127.0.0.1:3041";

export default defineConfig({
  testDir: "./tests",
  workers: process.env.CI ? 2 : undefined,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: { baseURL: url, browserName: "chromium", trace: "retain-on-failure" },
  webServer: { command: "npm run start -- --hostname 127.0.0.1 --port 3041", url, timeout: 30_000 },
});
