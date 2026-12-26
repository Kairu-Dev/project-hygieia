import fs from "node:fs";
import path from "node:path";
import { clerk, clerkSetup, setupClerkTestingToken } from "@clerk/testing/playwright";
import { expect, test as setup } from "@playwright/test";
import { getRoleHomePath } from "../lib/routes";
import {
  assertSafeE2EEnvironment,
  E2E_PERSONAS,
  getAuthStatePath,
} from "./helpers/personas";
import { cleanupE2ERecords, seedE2EPersonas } from "../scripts/seed-e2e-personas";

setup.describe.configure({ mode: "serial" });

setup("provision personas and authenticate all 6 roles", async ({ browser }) => {
  setup.setTimeout(180_000);
  assertSafeE2EEnvironment();

  await clerkSetup();
  await cleanupE2ERecords();
  await seedE2EPersonas();

  const authDir = path.resolve(process.cwd(), "playwright", ".auth");
  fs.mkdirSync(authDir, { recursive: true });

  for (const persona of E2E_PERSONAS) {
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
      await setupClerkTestingToken({ page });
      await page.goto("/", { waitUntil: "domcontentloaded" });

      await clerk.signIn({
        page,
        emailAddress: persona.email,
      });

      const homePath = getRoleHomePath(persona.role);
      await page.goto(homePath, { waitUntil: "domcontentloaded" });
      await expect(page).not.toHaveURL(/\/sign-in/);

      await context.storageState({ path: getAuthStatePath(persona.role) });
    } finally {
      await context.close();
    }
  }
});
