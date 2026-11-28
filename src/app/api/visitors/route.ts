import { NextResponse } from "next/server";

import { getVisitorStats, trackVisitor } from "@/lib/visitors";
import { isAuthenticatedRequest } from "@/lib/adminSession";
import { getClientIp } from "@/lib/clientIp";
import { hashIp } from "@/lib/ipHash";

export const runtime = "nodejs";

// Separate per-instance cooldowns: 2s for pageviews, 250ms for clicks/outbound
const cooldown = new Map<string, number>();
const PAGEVIEW_COOLDOWN_MS = 2_000;
const CLICK_COOLDOWN_MS = 250;
const MAX_KEYS = 8_000;

function isCooledDown(key: string, windowMs: number): boolean {
  const now = Date.now();
  const last = cooldown.get(key);
  if (last && now - last < windowMs) return true;
  if (cooldown.size >= MAX_KEYS) {
    const entries = [...cooldown.entries()].sort((a, b) => a[1] - b[1]);
    for (let i = 0; i < Math.ceil(entries.length / 2); i++) cooldown.delete(entries[i][0]);
  }
  cooldown.set(key, now);
  return false;
}

export async function POST(request: Request) {
  try {
    let body: {
      path?: string | null;
      referrer?: string | null;
      utm_source?: string | null;
      utm_medium?: string | null;
      utm_campaign?: string | null;
      kind?: string | null;
      time_on_page_ms?: number | null;
      max_scroll_pct?: number | null;
      engagement?: boolean;
      meta?: Record<string, unknown> | null;
    } = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const str = (v: unknown, max: number): string | null =>
      typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null;

    const path = str(body.path, 500);
    // Never pollute visitor analytics with admin dashboard visits/clicks
    if (path && (path.startsWith("/admin") || path.includes("/admin/"))) {
      return NextResponse.json({ success: true });
    }

    const engagement = body.engagement === true;
    const rawKind = typeof body.kind === "string" ? body.kind : null;
    const kind: "pageview" | "click" | "outbound" | "engagement" = engagement
      ? "engagement"
      : rawKind === "click"
        ? "click"
        : rawKind === "outbound"
          ? "outbound"
          : "pageview";

    const ip = getClientIp(request.headers);
    const ipHash = hashIp(ip);
    if (ipHash) {
      const isClickEvent = kind === "click" || kind === "outbound";
      const bucketKey = `${ipHash}:${isClickEvent ? "c" : kind}`;
      const windowMs = isClickEvent ? CLICK_COOLDOWN_MS : PAGEVIEW_COOLDOWN_MS;
      if (isCooledDown(bucketKey, windowMs)) {
        return NextResponse.json({ success: true });
      }
    }

    const timeOnPageMs =
      typeof body.time_on_page_ms === "number" && Number.isFinite(body.time_on_page_ms)
        ? Math.max(0, Math.min(Math.round(body.time_on_page_ms), 86_400_000))
        : null;
    const maxScrollPct =
      typeof body.max_scroll_pct === "number" && Number.isFinite(body.max_scroll_pct)
        ? Math.max(0, Math.min(100, Math.round(body.max_scroll_pct)))
        : null;
    const meta =
      body.meta && typeof body.meta === "object"
        ? (body.meta as Record<string, unknown>)
        : null;

    const referrer = str(body.referrer, 1000);

    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    trackVisitor(request.headers, {
      path,
      referrer,
      utmSource: str(body.utm_source, 255),
      utmMedium: str(body.utm_medium, 255),
      utmCampaign: str(body.utm_campaign, 255),
      kind,
      timeOnPageMs,
      maxScrollPct,
      meta,
    }).catch((error) => console.error("Visitor tracking error:", error));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Visitor tracking error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    if (!isAuthenticatedRequest(request)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const stats = await getVisitorStats();

    return NextResponse.json(stats);
  } catch (error) {
    console.error("Visitor stats error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
