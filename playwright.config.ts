import { defineConfig } from "@playwright/test";

const engine = process.env.PETAL_BROWSER;
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  workers: 2,
  use: {
    baseURL: process.env.PETAL_URL || "http://localhost:3000",
    browserName:
      engine === "firefox" || engine === "webkit" ? engine : "chromium",
    channel: engine === "chrome" || engine === "msedge" ? engine : undefined,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
});
