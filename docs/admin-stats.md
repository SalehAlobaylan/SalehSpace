# Admin stats — what it is, how it works, how to run it

Custom, private, PIN-gated telemetry for SalehSpace. No third-party analytics; everything lives in your Neon/Postgres database.

## What you get

- **`/admin/stats`** — full dashboard (Arabic/RTL aware): 30-day trend, most-visited pages, referrers, UTM, countries, device/OS, and last 100 events. PIN-gated like the rest of the admin surface.
- **Floating widget** — compact summary on the homepage (4 counters + link to the full dashboard).
- **Every page** — tracker now lives in `src/app/[Locale]/layout.tsx`.
- Per-visit telemetry: page path, referrer, UTM (`utm_source/medium/campaign`), time on page (hidden→beacon), max scroll depth, outbound-click captures (`kind = 'outbound'`).
- Bot filtering: headline numbers exclude bots; bot events are still counted as `botsFiltered`.

## Privacy

- **No raw IPs are stored.** IPs are HMAC-SHA256 hashed with `SITE_SALT` before any write.
- Display shows `v:<10 hex chars>` — a short deterministic tag, not an address.
- `visit_events` is pruned to **90 days** by a cron hitting `/api/cron/prune-visitors` (see `vercel.json`).
- Production requires `SITE_SALT`. Without it, tracking and login audit logging are **skipped** (fail closed); they never fall back to storing raw IPs.

## Environment variables

| Var | Needed for | Notes |
|---|---|---|
| `DATABASE_URL` | everything | Same DB as posts/blogs. |
| `ADMIN_PIN` | admin login | Unchanged — still 6 digits. |
| `AUTH_SECRET` | session signing | Optional; falls back to `ADMIN_PIN`. |
| `SITE_SALT` | hashing | **Required in production.** Generate: `openssl rand -hex 32` |
| `CRON_SECRET` | retention cron | Any random string. The cron route fails closed without it. |

## Applying migrations

`schema_migrations` tracks what has run. Migrations are applied in filename order.

```bash
# See status
DATABASE_URL=... npm run db:migrate:status

# If migration 002 was already applied manually, baseline it (mark as applied without running):
DATABASE_URL=... node scripts/migrate.mjs --baseline 2

# Apply everything pending (003 requires SITE_SALT):
DATABASE_URL=... SITE_SALT=... npm run db:migrate
```

Migration 002 upgrades the base tables; 003 backfills `ip_hash` from existing raw IPs via pgcrypto `hmac()` inside the transaction, then drops the raw columns.

## The cron

`vercel.json` registers a daily 03:00 job against `/api/cron/prune-visitors`. Vercel signs cron requests; set `CRON_SECRET` and the route accepts either `?secret=` or `Authorization: Bearer`.

## How the numbers are computed

- Headline (30d / 7d / today / uniques / returning): **human visitors only** (`NOT is_bot`).
- `totalVisits` = sum of `visit_count` on human visitor rows.
- Series / top pages / referrers: `visit_events` where `kind = 'pageview' AND NOT is_bot`.
- `engagement` beacons (time on page + scroll) **update the visitor row** — they never create events, so they don't inflate pageview counts.
- `outbound` clicks create events (`kind = 'outbound'`) anchored to the originating page — they appear in the recent feed, not in the trend chart.

## Rate protection

`POST /api/visitors` enforces a 2-second per-IP-hash cooldown (in-memory, per instance) and silently drops excess events.
