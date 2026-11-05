#!/usr/bin/env node
/**
 * Apply SQL migrations in db/ in filename order, tracked in `schema_migrations`.
 *
 * Usage:
 *   node scripts/migrate.mjs              # apply pending migrations
 *   node scripts/migrate.mjs --baseline 2 # mark migrations with number <= 2 as applied
 *                                           (use after manually applying 002)
 *   node scripts/migrate.mjs --status     # list applied / pending
 *
 * Requires DATABASE_URL. Migration 003 requires SITE_SALT.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import postgres from 'postgres';

const MIGRATIONS_DIR = path.join(process.cwd(), 'db');
const MIGRATION_RE = /^(?:migration-)?(\d+)(?:-([^.]+))?\.sql$/;

function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

function listMigrations() {
  return readdirSync(MIGRATIONS_DIR)
    .filter((f) => MIGRATION_RE.test(f))
    .map((f) => {
      const match = f.match(MIGRATION_RE);
      return { file: f, num: Number(match[1]), name: match[2] ?? '' };
    })
    .sort((a, b) => a.num - b.num || a.file.localeCompare(b.file));
}

async function main() {
  const args = process.argv.slice(2);
  const baselineFlag = args.indexOf('--baseline');
  const baseline = baselineFlag >= 0 ? Number(args[baselineFlag + 1] ?? '0') : null;
  const statusOnly = args.includes('--status');

  const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL;
  if (!databaseUrl) fail('DATABASE_URL is not set.');

  const sql = postgres(databaseUrl, { prepare: false, max: 1 });

  try {
    await sql`CREATE TABLE IF NOT EXISTS schema_migrations (
      filename TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;

    const appliedRows = await sql`SELECT filename FROM schema_migrations`;
    const applied = new Set(appliedRows.map((r) => r.filename));
    const migrations = listMigrations();

    if (statusOnly) {
      for (const m of migrations) {
        console.log(`${applied.has(m.file) ? '✓' : '○'} ${m.file}`);
      }
      return;
    }

    if (baseline !== null) {
      if (!Number.isFinite(baseline)) fail('--baseline requires a number (e.g. --baseline 2).');
      const toMark = migrations.filter((m) => m.num <= baseline && !applied.has(m.file));
      if (toMark.length === 0) {
        console.log('Nothing to baseline.');
        return;
      }
      for (const m of toMark) {
        await sql`INSERT INTO schema_migrations (filename) VALUES (${m.file}) ON CONFLICT DO NOTHING`;
        console.log(`⇢ marked applied: ${m.file}`);
      }
      console.log('Baseline complete. Re-run without --baseline to apply remaining migrations.');
      return;
    }

    const pending = migrations.filter((m) => !applied.has(m.file));
    if (pending.length === 0) {
      console.log('All migrations applied.');
      return;
    }

    for (const m of pending) {
      const contents = readFileSync(path.join(MIGRATIONS_DIR, m.file), 'utf8');
      const needsSalt = contents.includes('app.site_salt');
      const salt = process.env.SITE_SALT?.trim() || null;

      if (needsSalt && !salt) {
        fail(`${m.file} requires SITE_SALT. Set it in the environment and re-run.`);
      }

      console.log(`→ applying ${m.file}…`);
      await sql.begin(async (tx) => {
        if (salt) {
          await tx`SELECT set_config('app.site_salt', ${salt}, false)`;
        }
        // simple: send the whole file as one multi-statement query —
        // handles DO $$...$$ blocks and dollar-quoted bodies safely.
        await tx.unsafe(contents, [], { simple: true });
        await tx`INSERT INTO schema_migrations (filename) VALUES (${m.file})`;
      });
      console.log(`✓ applied ${m.file}`);
    }

    console.log('Done.');
  } finally {
    await sql.end({ timeout: 5 });
  }
}

main().catch((error) => {
  console.error('Migration failed:', error);
  process.exit(1);
});
