import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, ".env.local") });
dotenv.config({ path: path.resolve(__dirname, ".env") });

const port = process.env.PLAYWRIGHT_PORT || "3005";
const baseURL = process.env.PLAYWRIGHT_BASE_URL || `http://localhost:${port}`;
const useBuild = process.env.E2E_USE_BUILD === "true";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: {
    timeout: 15_000,
  },
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "playwright-report" }],
  ],
  globalTeardown: "./e2e/global.teardown.ts",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    navigationTimeout: 30_000,
    actionTimeout: 15_000,
  },
  webServer: {
    command: useBuild
      ? `npx next start -p ${port}`
      : `npx next dev -p ${port}`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      ...process.env,
      E2E_TEST: "true",
    },
  },
  projects: [
    {
      name: "setup",
      testMatch: /auth\.setup\.ts/,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "unauthenticated",
      testMatch: /rbac-unauthenticated\.spec\.ts/,
      use: {
        ...devices["Desktop Chrome"],
        storageState: { cookies: [], origins: [] },
      },
    },
    {
      name: "rbac-matrix",
      testMatch: /rbac-matrix\.spec\.ts/,
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "role-dashboards",
      testMatch: /dashboards\/.*\.spec\.ts/,
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "dynamic-pages",
      testMatch: /pages\/.*\.spec\.ts/,
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "cross-role-flows",
      testMatch: /flows\/.*\.spec\.ts/,
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "firefox-smoke",
      testMatch: /cross-browser\/.*\.spec\.ts/,
      dependencies: ["setup"],
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "webkit-desktop-smoke",
      testMatch: /cross-browser\/.*\.spec\.ts/,
      dependencies: ["setup"],
      use: { ...devices["Desktop Safari"] },
    },
    {
      name: "webkit-mobile-smoke",
      testMatch: /cross-browser\/.*\.spec\.ts/,
      dependencies: ["setup"],
      use: {
        ...devices["iPhone 14"],
        viewport: { width: 390, height: 844 },
      },
    },
  ],
});
