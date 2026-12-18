import "server-only";

import { getDbOrNull } from "./db";
import { shortHash } from "./ipHash";
import {
  AdminProductInterestStats,
  emptyAdminProductInterestStats,
  getAdminProductInterestStats,
} from "./productInterests";

export interface DayPoint {
  day: string; // YYYY-MM-DD
  visits: number;
  uniques: number;
}

export interface RankedRow {
  label: string;
  count: number;
}

export interface ActiveVisitorRow {
  visitor: string;
  country: string | null;
  device: string | null;
  clicks: number;
  lastActive: string;
  actions: string[];
}

export interface RecentEvent {
  id: number;
  visitor: string;
  path: string | null;
  referrer: string | null;
  kind: string;
  target: string | null;
  country: string | null;
  device: string | null;
  os: string | null;
  is_bot: boolean;
  created_at: string;
}

export interface AdminStats {
  rangeDays: number;
  overview: {
    visits30d: number;
    uniques30d: number;
    visitsPrev30d: number;
    uniquesPrev30d: number;
    visits7d: number;
    uniques7d: number;
    visitorsToday: number;
    returningVisitors: number;
    botEvents: number;
    avgTimeOnPageMs: number | null;
    avgMaxScrollPct: number | null;
    activeClickers30d: number;
    totalClicks30d: number;
  };
  series: DayPoint[];
  topPages: RankedRow[];
  topClicks: RankedRow[];
  activeVisitors: ActiveVisitorRow[];
  topReferrers: RankedRow[];
  topUtm: RankedRow[];
  geoTop: RankedRow[];
  deviceTop: RankedRow[];
  osTop: RankedRow[];
  recent: RecentEvent[];
  productInterest: AdminProductInterestStats;
}

const EMPTY: AdminStats = {
  rangeDays: 30,
  overview: {
    visits30d: 0,
    uniques30d: 0,
    visitsPrev30d: 0,
    uniquesPrev30d: 0,
    visits7d: 0,
    uniques7d: 0,
    visitorsToday: 0,
    returningVisitors: 0,
    botEvents: 0,
    avgTimeOnPageMs: null,
    avgMaxScrollPct: null,
    activeClickers30d: 0,
    totalClicks30d: 0,
  },
  series: [],
  topPages: [],
  topClicks: [],
  activeVisitors: [],
  topReferrers: [],
  topUtm: [],
  geoTop: [],
  deviceTop: [],
  osTop: [],
  recent: [],
  productInterest: emptyAdminProductInterestStats(),
};

const REFERRER_HOST = /^https?:\/\/([^/]+)/i;

export function referrerHost(ref: string | null): string | null {
  if (!ref) return null;
  const match = ref.match(REFERRER_HOST);
  return match?.[1]?.replace(/^www\./i, "").toLowerCase() ?? null;
}

function extractTargetFromMeta(meta: unknown, kind: string): string | null {
  if (!meta) return null;
  let obj: Record<string, unknown> | null = null;
  if (typeof meta === "string") {
    try {
      obj = JSON.parse(meta) as Record<string, unknown>;
    } catch {
      return null;
    }
  } else if (typeof meta === "object") {
    obj = meta as Record<string, unknown>;
  }
  if (!obj) return null;

  const action = typeof obj.action === "string" ? obj.action.trim() : "";
  const label = typeof obj.label === "string" ? obj.label.trim() : "";
  const host = typeof obj.host === "string" ? obj.host.trim() : "";
  const text = typeof obj.text === "string" ? obj.text.trim() : "";

  if (kind === "outbound") {
    if (text && host) return `${text} (${host})`;
    return host || text || null;
  }
  if (action && label && label !== action) return `${action} · ${label}`;
  return label || action || text || host || null;
}

export async function getAdminStats(rangeDays = 30): Promise<AdminStats> {
  const db = getDbOrNull();
  if (!db) return EMPTY;

  const days = Math.max(7, Math.min(180, Math.round(rangeDays)));

  try {
    const [overviewRow] = await db<
      {
        visits_30d: number;
        uniques_30d: number;
        visits_prev: number;
        uniques_prev: number;
        visits_7d: number;
        uniques_7d: number;
        today: number;
        returning: number;
        bot_events: number;
        avg_time: number | null;
        avg_scroll: number | null;
        active_clickers_30d: number;
        total_clicks_30d: number;
      }[]
    >`
      WITH cur AS (SELECT ip_hash, SUM(visit_count)::int AS v FROM visitors WHERE NOT is_bot AND last_seen_at >= NOW() - INTERVAL '30 days' GROUP BY ip_hash),
           prev AS (SELECT ip_hash, SUM(visit_count)::int AS v FROM visitors WHERE NOT is_bot AND last_seen_at >= NOW() - INTERVAL '60 days' AND last_seen_at < NOW() - INTERVAL '30 days' GROUP BY ip_hash),
           week AS (SELECT ip_hash, SUM(visit_count)::int AS v FROM visitors WHERE NOT is_bot AND last_seen_at >= NOW() - INTERVAL '7 days' GROUP BY ip_hash),
           clicks AS (
             SELECT ip_hash
             FROM visit_events
             WHERE kind IN ('click', 'outbound') AND NOT is_bot AND created_at >= NOW() - make_interval(days => ${days})
           )
      SELECT
        COALESCE((SELECT SUM(v) FROM cur), 0)::int AS visits_30d,
        (SELECT COUNT(*) FROM cur)::int AS uniques_30d,
        COALESCE((SELECT SUM(v) FROM prev), 0)::int AS visits_prev,
        (SELECT COUNT(*) FROM prev)::int AS uniques_prev,
        COALESCE((SELECT SUM(v) FROM week), 0)::int AS visits_7d,
        (SELECT COUNT(*) FROM week)::int AS uniques_7d,
        (SELECT COUNT(DISTINCT ip_hash) FROM visitors WHERE NOT is_bot AND last_seen_at >= CURRENT_DATE)::int AS today,
        (SELECT COUNT(*) FROM visitors WHERE visit_count > 1 AND NOT is_bot)::int AS returning,
        (SELECT COUNT(*) FROM visit_events WHERE is_bot = true AND created_at >= NOW() - INTERVAL '30 days')::int AS bot_events,
        (SELECT AVG(time_on_page_ms)::float FROM visitors WHERE NOT is_bot AND time_on_page_ms IS NOT NULL) AS avg_time,
        (SELECT AVG(max_scroll_pct)::float FROM visitors WHERE NOT is_bot AND max_scroll_pct IS NOT NULL) AS avg_scroll,
        (SELECT COUNT(DISTINCT ip_hash) FROM clicks)::int AS active_clickers_30d,
        (SELECT COUNT(*) FROM clicks)::int AS total_clicks_30d
    `;

    const seriesRaw = await db<{ day: string; visits: number; uniques: number }[]>`
      SELECT
        to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS day,
        COUNT(*)::int AS visits,
        COUNT(DISTINCT ip_hash)::int AS uniques
      FROM visit_events
      WHERE kind = 'pageview' AND NOT is_bot AND created_at >= NOW() - make_interval(days => ${days})
      GROUP BY 1
      ORDER BY 1
    `;

    const seriesMap = new Map(seriesRaw.map((r) => [r.day, r]));
    const series: DayPoint[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const row = seriesMap.get(key);
      series.push({ day: key, visits: row?.visits ?? 0, uniques: row?.uniques ?? 0 });
    }

    const topPagesRaw = await db<{ label: string | null; count: number }[]>`
      SELECT COALESCE(NULLIF(path, ''), '(no path)') AS label, COUNT(*)::int AS count
      FROM visit_events
      WHERE kind = 'pageview' AND NOT is_bot AND created_at >= NOW() - make_interval(days => ${days})
      GROUP BY 1 ORDER BY count DESC LIMIT 10
    `;

    // Top clicks & outbound interactions
    const clickEventsRaw = await db<
      {
        ip_hash: string;
        kind: string;
        meta: unknown;
        created_at: string;
        country: string | null;
        device: string | null;
      }[]
    >`
      SELECT
        ve.ip_hash::text AS ip_hash,
        ve.kind,
        ve.meta,
        ve.created_at::text,
        v.country,
        v.device
      FROM visit_events ve
      LEFT JOIN visitors v ON v.ip_hash = ve.ip_hash
      WHERE ve.kind IN ('click', 'outbound')
        AND NOT ve.is_bot
        AND ve.created_at >= NOW() - make_interval(days => ${days})
      ORDER BY ve.created_at DESC
      LIMIT 600
    `;

    const clickCounts = new Map<string, number>();
    const visitorMap = new Map<
      string,
      { country: string | null; device: string | null; clicks: number; lastActive: string; actions: Set<string> }
    >();

    for (const ev of clickEventsRaw) {
      const target = extractTargetFromMeta(ev.meta, ev.kind) || ev.kind;
      clickCounts.set(target, (clickCounts.get(target) ?? 0) + 1);

      const cur = visitorMap.get(ev.ip_hash);
      if (!cur) {
        visitorMap.set(ev.ip_hash, {
          country: ev.country,
          device: ev.device,
          clicks: 1,
          lastActive: ev.created_at,
          actions: new Set([target]),
        });
      } else {
        cur.clicks += 1;
        if (cur.actions.size < 4) cur.actions.add(target);
      }
    }

    const topClicks: RankedRow[] = [...clickCounts.entries()]
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 12);

    const activeVisitors: ActiveVisitorRow[] = [...visitorMap.entries()]
      .map(([ipHash, info]) => ({
        visitor: shortHash(ipHash),
        country: info.country,
        device: info.device,
        clicks: info.clicks,
        lastActive: info.lastActive,
        actions: [...info.actions],
      }))
      .sort((a, b) => b.clicks - a.clicks)
      .slice(0, 15);

    const topReferrersRaw = await db<{ referrer: string | null; count: number }[]>`
      SELECT referrer, COUNT(*)::int AS count
      FROM visit_events
      WHERE kind = 'pageview' AND NOT is_bot AND referrer IS NOT NULL AND created_at >= NOW() - make_interval(days => ${days})
      GROUP BY 1 ORDER BY count DESC LIMIT 100
    `;
    const referrerCounts = new Map<string, number>();
    for (const row of topReferrersRaw) {
      const host = referrerHost(row.referrer);
      if (!host) continue;
      referrerCounts.set(host, (referrerCounts.get(host) ?? 0) + row.count);
    }
    const topReferrers: RankedRow[] = [...referrerCounts.entries()]
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const topUtmRaw = await db<RankedRow[]>`
      SELECT COALESCE(utm_source, '(none)') AS label, COUNT(*)::int AS count
      FROM visit_events
      WHERE kind = 'pageview' AND NOT is_bot AND created_at >= NOW() - make_interval(days => ${days})
      GROUP BY 1 ORDER BY count DESC LIMIT 10
    `;

    const geoTopRaw = await db<RankedRow[]>`
      SELECT COALESCE(country, 'Unknown') AS label, COUNT(*)::int AS count
      FROM visitors
      WHERE NOT is_bot
      GROUP BY 1 ORDER BY count DESC LIMIT 10
    `;

    const deviceTop = await db<RankedRow[]>`
      SELECT COALESCE(device, 'Unknown') AS label, COUNT(*)::int AS count
      FROM visitors WHERE NOT is_bot GROUP BY 1 ORDER BY count DESC LIMIT 5
    `;

    const osTop = await db<RankedRow[]>`
      SELECT COALESCE(os, 'Unknown') AS label, COUNT(*)::int AS count
      FROM visitors WHERE NOT is_bot GROUP BY 1 ORDER BY count DESC LIMIT 5
    `;

    const recentRaw = await db<
      Array<Omit<RecentEvent, "visitor" | "target"> & { ip_hash: string; meta: unknown }>
    >`
      SELECT
        ve.id::int,
        ve.ip_hash::text AS ip_hash,
        ve.path,
        ve.referrer,
        ve.kind,
        ve.meta,
        ve.created_at::text,
        ve.is_bot,
        v.country,
        v.device,
        v.os
      FROM visit_events ve
      LEFT JOIN visitors v ON v.ip_hash = ve.ip_hash
      ORDER BY ve.created_at DESC
      LIMIT 100
    `;

    const recent: RecentEvent[] = recentRaw.map(({ ip_hash, meta, ...row }) => ({
      ...row,
      visitor: shortHash(ip_hash),
      target: extractTargetFromMeta(meta, row.kind),
    }));

    const productInterest = await getAdminProductInterestStats(days);

    return {
      rangeDays: days,
      overview: {
        visits30d: overviewRow?.visits_30d ?? 0,
        uniques30d: overviewRow?.uniques_30d ?? 0,
        visitsPrev30d: overviewRow?.visits_prev ?? 0,
        uniquesPrev30d: overviewRow?.uniques_prev ?? 0,
        visits7d: overviewRow?.visits_7d ?? 0,
        uniques7d: overviewRow?.uniques_7d ?? 0,
        visitorsToday: overviewRow?.today ?? 0,
        returningVisitors: overviewRow?.returning ?? 0,
        botEvents: overviewRow?.bot_events ?? 0,
        avgTimeOnPageMs: overviewRow?.avg_time ?? null,
        avgMaxScrollPct: overviewRow?.avg_scroll ?? null,
        activeClickers30d: overviewRow?.active_clickers_30d ?? 0,
        totalClicks30d: overviewRow?.total_clicks_30d ?? 0,
      },
      series,
      topPages: topPagesRaw.map((r) => ({ label: r.label ?? "(no path)", count: r.count })),
      topClicks,
      activeVisitors,
      topReferrers,
      topUtm: topUtmRaw,
      geoTop: geoTopRaw,
      deviceTop,
      osTop,
      recent,
      productInterest,
    };
  } catch (error) {
    console.error("getAdminStats failed:", error);
    return EMPTY;
  }
}
