#!/usr/bin/env node
/**
 * Applies Commit Stories SQL migrations (004 + 005) idempotently against DATABASE_URL.
 *
 * Usage:
 *   npm run db:migrate:stories
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import postgres from "postgres";

const envPath = path.join(process.cwd(), ".env");
if (existsSync(envPath) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(envPath);
}

const MIGRATIONS = [
  "004-commit-stories.sql",
  "005-commit-3d-scenes.sql",
  "006-clippings-volumes-beacons.sql",
  "007-clippings-arabic-i18n.sql",
  "008-clippings-repo-policy.sql",
  "009-clippings-skipped-flag.sql",
];

async function main() {
  const databaseUrl =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL;

  if (!databaseUrl) {
    console.error("DATABASE_URL is not set.");
    process.exit(1);
  }

  const sql = postgres(databaseUrl, { prepare: false, max: 1 });
  try {
    for (const file of MIGRATIONS) {
      const sqlPath = path.join(process.cwd(), "db", file);
      if (!existsSync(sqlPath)) continue;
      const contents = readFileSync(sqlPath, "utf8");
      console.log(`Applying db/${file}...`);
      await sql.begin(async (tx) => {
        await tx.unsafe(contents, [], { simple: true });
      });
    }
    console.log("Commit stories & 3D scene schema is ready.");
  } finally {
    await sql.end({ timeout: 5 });
  }
}

main().catch((error) => {
  console.error("Migration failed:", error);
  process.exit(1);
});
