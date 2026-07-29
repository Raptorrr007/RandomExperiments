// @ts-check
import { defineConfig, devices } from "@playwright/test";
import { existsSync } from "node:fs";

const BASE_URL = process.env.VR_BASE_URL ?? "http://localhost:3000";

/**
 * Chromium only, and deliberately so. Visual regression across browser engines
 * produces sub-pixel font and compositing differences that read as failures and
 * aren't — you end up loosening the tolerance until the suite stops catching
 * real regressions. One engine, tight tolerance, real signal.
 */
const chromium =
  process.env.PLAYWRIGHT_CHROMIUM ??
  ["/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p) => existsSync(p));

export default defineConfig({
  testDir: ".",
  testMatch: /motion-snapshot\.spec\.mjs/,
  snapshotDir: "../../../../tests/visual/__snapshots__",
  outputDir: "../../../../tests/visual/.results",

  // Motion is timing-sensitive; a retry that passes is a signal the snapshot
  // isn't deterministic yet. Fix the determinism rather than raising this.
  retries: 0,
  workers: 1,
  reporter: [["list"], ["html", { outputFolder: "../../../../tests/visual/.report", open: "never" }]],

  use: {
    baseURL: BASE_URL,
    ...devices["Desktop Chrome"],
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    colorScheme: "light",
    timezoneId: "UTC",
    locale: "en-GB",
    launchOptions: chromium ? { executablePath: chromium } : undefined,
  },

  expect: {
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.01,
      animations: "disabled",
      scale: "css",
    },
  },

  webServer: process.env.VR_NO_SERVER
    ? undefined
    : {
        command: "npm run start",
        url: BASE_URL,
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
