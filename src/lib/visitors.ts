import "server-only";

import { getDbOrNull } from "./db";
import { getClientIp, getGeoFromHeaders, parseDevice } from "./clientIp";

export interface Visitor {
  id: number;
  ip_address: string;
  user_agent: string | null;
  country: string | null;
  first_seen_at: string;
  last_seen_at: string;
  visited_at: string; // back-compat alias for last_seen_at
  visit_count: number;
  device: string | null;
  os: string | null;
  is_bot: boolean;
}

export interface GeoSlice {
  country: string;
  count: number;
}

export interface VisitorStats {
  totalVisits: number;
  uniqueVisitors: number;
  returningVisitors: number;
  botsFiltered: number;
  visitorsToday: number;
  geoTop: GeoSlice[];
  recentVisitors: Visitor[];
}

interface TrackOpts {
  path?: string | null;
  referrer?: string | null;
}

export async function trackVisitor(headers: Headers, opts: TrackOpts = {}): Promise<void> {
  const db = getDbOrNull();
  if (!db) return;

  const ip = getClientIp(headers);
  if (!ip) return; // never store "unknown" as a phantom visitor

  const userAgent = headers.get("user-agent") || null;
  const geo = getGeoFromHeaders(headers);
  const device = parseDevice(userAgent);

  await db`
    INSERT INTO visitors (
      ip_address, user_agent, country, region, city,
      device, os, is_bot, first_seen_at, last_seen_at, visit_count
    ) VALUES (
      ${ip}, ${userAgent}, ${geo.countryCode}, ${geo.region}, ${geo.city},
      ${device.device}, ${device.os}, ${device.isBot}, NOW(), NOW(), 1
    )
    ON CONFLICT (ip_address) DO UPDATE SET
      user_agent = EXCLUDED.user_agent,
      country = COALESCE(EXCLUDED.country, visitors.country),
      region = COALESCE(EXCLUDED.region, visitors.region),
      city = COALESCE(EXCLUDED.city, visitors.city),
      device = EXCLUDED.device,
      os = COALESCE(EXCLUDED.os, visitors.os),
      is_bot = visitors.is_bot OR EXCLUDED.is_bot,
      last_seen_at = GREATEST(visitors.last_seen_at, EXCLUDED.last_seen_at),
      visit_count = visitors.visit_count + 1
  `;

  await db`
    INSERT INTO visit_events (ip_address, path, referrer, is_bot)
    VALUES (${ip}, ${opts.path ?? null}, ${opts.referrer ?? null}, ${device.isBot})
  `;
}

export async function getVisitorStats(): Promise<VisitorStats> {
  const db = getDbOrNull();

  if (!db) {
    return {
      totalVisits: 0,
      uniqueVisitors: 0,
      returningVisitors: 0,
      botsFiltered: 0,
      visitorsToday: 0,
      geoTop: [],
      recentVisitors: [],
    };
  }

  // Schema-version detection: if the migration hasn't been applied, fall back to the
  // legacy column set so the admin panel shows 0s instead of 500-ing into invisibility.
  let hasNewSchema = true;
  try {
    await db`SELECT visit_count, first_seen_at, last_seen_at, region, city, device, os, is_bot FROM visitors LIMIT 0`;
  } catch {
    hasNewSchema = false;
  }

  if (!hasNewSchema) {
    return getVisitorStatsLegacy(db);
  }

  try {
    const [totalRow] = await db<{ count: number; visits: number }[]>`
      SELECT COUNT(*)::int AS count,
             COALESCE(SUM(visit_count), 0)::int AS visits
      FROM visitors
    `;

    const [returningRow] = await db<{ count: number }[]>`
      SELECT COUNT(*)::int AS count FROM visitors WHERE visit_count > 1
    `;

    const [todayRow] = await db<{ count: number }[]>`
      SELECT COUNT(*)::int AS count
      FROM visitors WHERE last_seen_at >= CURRENT_DATE
    `;

    const [botsRow] = await db<{ count: number }[]>`
      SELECT COUNT(*)::int AS count FROM visit_events WHERE is_bot = true
    `;

    const geoTop = await db<GeoSlice[]>`
      SELECT COALESCE(country, 'Unknown') AS country, COUNT(*)::int AS count
      FROM visitors
      GROUP BY 1 ORDER BY count DESC LIMIT 10
    `;

    const recentVisitors = await db<Visitor[]>`
      SELECT
        id::int,
        ip_address::text,
        user_agent,
        country,
        first_seen_at::text,
        last_seen_at::text,
        last_seen_at::text AS visited_at,
        visit_count::int,
        device,
        os,
        is_bot
      FROM visitors
      ORDER BY last_seen_at DESC
      LIMIT 100
    `;

    return {
      totalVisits: totalRow?.visits || 0,
      uniqueVisitors: totalRow?.count || 0,
      returningVisitors: returningRow?.count || 0,
      botsFiltered: botsRow?.count || 0,
      visitorsToday: todayRow?.count || 0,
      geoTop: geoTop || [],
      recentVisitors,
    };
  } catch (error) {
    console.error("getVisitorStats (new schema) failed, falling back to legacy:", error);
    return getVisitorStatsLegacy(db);
  }
}

async function getVisitorStatsLegacy(db: ReturnType<typeof getDbOrNull>): Promise<VisitorStats> {
  const empty = {
    totalVisits: 0,
    uniqueVisitors: 0,
    returningVisitors: 0,
    botsFiltered: 0,
    visitorsToday: 0,
    geoTop: [] as GeoSlice[],
    recentVisitors: [] as Visitor[],
  };
  if (!db) return empty;
  try {
    const [totalRow] = await db<{ count: number }[]>`
      SELECT COUNT(*)::int AS count FROM visitors
    `;
    const recentVisitors = await db<Visitor[]>`
      SELECT
        id::int,
        ip_address::text,
        user_agent,
        country,
        visited_at::text AS first_seen_at,
        visited_at::text AS last_seen_at,
        visited_at::text,
        1::int AS visit_count,
        NULL::text AS device,
        NULL::text AS os,
        false AS is_bot
      FROM visitors
      ORDER BY visited_at DESC
      LIMIT 100
    `;
    return {
      ...empty,
      totalVisits: totalRow?.count || 0,
      uniqueVisitors: totalRow?.count || 0,
      recentVisitors,
    };
  } catch (legacyError) {
    console.error("getVisitorStats (legacy) failed:", legacyError);
    return empty;
  }
}
