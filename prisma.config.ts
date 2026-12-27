import "dotenv/config";
import { defineConfig, env } from "prisma/config";

const rawMigrationUrl = process.env.DIRECT_URL || env("DATABASE_URL");
const directMigrationUrl = rawMigrationUrl.includes("-pooler.")
  ? rawMigrationUrl.replace("-pooler.", ".")
  : rawMigrationUrl;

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
