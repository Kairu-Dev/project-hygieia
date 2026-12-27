import "dotenv/config";
import { defineConfig, env } from "prisma/config";

function toDirectMigrationUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.includes("-pooler.")) {
      parsed.hostname = parsed.hostname.replace("-pooler.", ".");
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

const rawMigrationUrl = process.env.DIRECT_URL || env("DATABASE_URL");
const directMigrationUrl = toDirectMigrationUrl(rawMigrationUrl);

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: directMigrationUrl,
  },
});
