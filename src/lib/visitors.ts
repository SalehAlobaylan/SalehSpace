import "server-only";

import { getDbOrNull } from "./db";
import { getClientIp, getGeoFromHeaders, parseDevice } from "./clientIp";
import { hashIp, shortHash } from "./ipHash";

export interface Visitor {
  id: number;
  /** Short display id derived from the HMAC hash — never the raw IP. */
  visitor: string;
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
  avgTimeOnPageMs: number | null;
  avgMaxScrollPct: number | null;
  geoTop: GeoSlice[];
  recentVisitors: Visitor[];
}

export interface TrackOpts {
  path?: string | null;
  referrer?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  kind?: "pageview" | "click" | "outbound" | "engagement";
  timeOnPageMs?: number | null;
  maxScrollPct?: number | null;
  meta?: Record<string, unknown> | null;
}

const MAX_TEXT = 1000;

function cleanText(value: string | null | undefined, max = MAX_TEXT): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, max);
}

export async function trackVisitor(headers: Headers, opts: TrackOpts = {}): Promise<void> {
  const db = getDbOrNull();
  if (!db) return;

  const ip = getClientIp(headers);
  const ipHash = hashIp(ip);
  if (!ipHash) return; // fail closed when SITE_SALT is missing in production

  const userAgent = cleanText(headers.get("user-agent") || null, 512);
  const geo = getGeoFromHeaders(headers);
  const device = parseDevice(userAgent);
  const path = cleanText(opts.path, 500);
  if (path && (path.startsWith("/admin") || path.includes("/admin/"))) return;
  const referrer = cleanText(opts.referrer);
  const utmSource = cleanText(opts.utmSource, 255);
  const utmMedium = cleanText(opts.utmMedium, 255);
  const utmCampaign = cleanText(opts.utmCampaign, 255);
  const kind = opts.kind ?? "pageview";
  const isEngagement = kind === "engagement";
  const timeOnPageMs =
    typeof opts.timeOnPageMs === "number" && Number.isFinite(opts.timeOnPageMs) && opts.timeOnPageMs >= 0
      ? Math.min(Math.round(opts.timeOnPageMs), 86_400_000)
      : null;
  const maxScrollPct =
    typeof opts.maxScrollPct === "number" && Number.isFinite(opts.maxScrollPct)
      ? Math.max(0, Math.min(100, Math.round(opts.maxScrollPct)))
      : null;
  const metaJson = opts.meta ? JSON.stringify(opts.meta).slice(0, 4000) : null;

  // Engagement beacons update the aggregate row instead of creating phantom events.
  await db`
    INSERT INTO visitors (
      ip_hash, user_agent, country, region, city,
      device, os, is_bot, first_seen_at, last_seen_at, visit_count,
      time_on_page_ms, max_scroll_pct
    ) VALUES (
      ${ipHash}, ${userAgent}, ${geo.countryCode}, ${geo.region}, ${geo.city},
      ${device.device}, ${device.os}, ${device.isBot}, NOW(), NOW(), 1,
      ${timeOnPageMs}, ${maxScrollPct}
    )
    ON CONFLICT (ip_hash) DO UPDATE SET
      user_agent = EXCLUDED.user_agent,
      country = COALESCE(EXCLUDED.country, visitors.country),
      region = COALESCE(EXCLUDED.region, visitors.region),
      city = COALESCE(EXCLUDED.city, visitors.city),
      device = EXCLUDED.device,
      os = COALESCE(EXCLUDED.os, visitors.os),
      is_bot = visitors.is_bot OR EXCLUDED.is_bot,
      last_seen_at = GREATEST(visitors.last_seen_at, EXCLUDED.last_seen_at),
      visit_count = CASE WHEN ${kind === "pageview"} THEN visitors.visit_count + 1 ELSE visitors.visit_count END,
      time_on_page_ms = GREATEST(visitors.time_on_page_ms, EXCLUDED.time_on_page_ms),
      max_scroll_pct = GREATEST(visitors.max_scroll_pct, EXCLUDED.max_scroll_pct)
  `;

  // Only pageview/outbound clicks create events; engagement beacons are already folded into `visitors`.
  if (!isEngagement) {
    await db`
      INSERT INTO visit_events (
        ip_hash, path, referrer, kind, utm_source, utm_medium, utm_campaign,
        time_on_page_ms, max_scroll_pct, meta, is_bot
      ) VALUES (
        ${ipHash}, ${path}, ${referrer}, ${kind}, ${utmSource}, ${utmMedium}, ${utmCampaign},
        ${timeOnPageMs}, ${maxScrollPct}, ${metaJson}::jsonb, ${device.isBot}
      )
    `;
  }
}

const EMPTY_STATS: VisitorStats = {
  totalVisits: 0,
  uniqueVisitors: 0,
  returningVisitors: 0,
  botsFiltered: 0,
  visitorsToday: 0,
  avgTimeOnPageMs: null,
  avgMaxScrollPct: null,
  geoTop: [],
  recentVisitors: [],
};

export async function getVisitorStats(): Promise<VisitorStats> {
  const db = getDbOrNull();
  if (!db) return EMPTY_STATS;

  try {
    const [totals] = await db<{ humans: number; human_visits: number; bots: number }[]>`
      SELECT
        COUNT(*) FILTER (WHERE NOT is_bot)::int AS humans,
        COALESCE(SUM(visit_count) FILTER (WHERE NOT is_bot), 0)::int AS human_visits,
        COUNT(*) FILTER (WHERE is_bot)::int AS bots
      FROM visitors
    `;

    const [returningRow] = await db<{ count: number }[]>`
      SELECT COUNT(*)::int AS count FROM visitors WHERE visit_count > 1 AND NOT is_bot
    `;

    const [todayRow] = await db<{ count: number }[]>`
      SELECT COUNT(*)::int AS count FROM visitors WHERE last_seen_at >= CURRENT_DATE AND NOT is_bot
    `;

    const [engagementRow] = await db<{ avg_time: number | null; avg_scroll: number | null }[]>`
      SELECT
        AVG(time_on_page_ms)::float AS avg_time,
        AVG(max_scroll_pct)::float AS avg_scroll
      FROM visitors
      WHERE time_on_page_ms IS NOT NULL AND NOT is_bot
    `;

    const geoTop = await db<GeoSlice[]>`
      SELECT COALESCE(country, 'Unknown') AS country, COUNT(*)::int AS count
      FROM visitors
      WHERE NOT is_bot
      GROUP BY 1 ORDER BY count DESC LIMIT 10
    `;

    const recentRows = await db<Array<Omit<Visitor, "visitor"> & { ip_hash: string }>>`
      SELECT
        id::int,
        ip_hash::text AS ip_hash,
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

    const recentVisitors: Visitor[] = recentRows.map(({ ip_hash, ...v }) => ({
      ...v,
      visitor: shortHash(ip_hash),
    }));

    return {
      totalVisits: totals?.human_visits || 0,
      uniqueVisitors: totals?.humans || 0,
      returningVisitors: returningRow?.count || 0,
      botsFiltered: totals?.bots || 0,
      visitorsToday: todayRow?.count || 0,
      avgTimeOnPageMs: engagementRow?.avg_time ?? null,
      avgMaxScrollPct: engagementRow?.avg_scroll ?? null,
      geoTop: geoTop || [],
      recentVisitors,
    };
  } catch (error) {
    console.error("getVisitorStats failed:", error);
    return EMPTY_STATS;
  }
}
