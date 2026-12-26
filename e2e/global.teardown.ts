import "./helpers/load-env";
import db from "../lib/db";
import { cleanupE2ERecords } from "../scripts/seed-e2e-personas";

export default async function globalTeardown() {
  try {
    await cleanupE2ERecords();
  } catch (error) {
    console.error(
      "[E2E teardown] Cleanup failed:",
      error instanceof Error ? error.message : String(error)
    );
  } finally {
    await db.$disconnect();
  }
}
