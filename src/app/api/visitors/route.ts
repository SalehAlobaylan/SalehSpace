import { NextResponse } from "next/server";

import { getVisitorStats, trackVisitor } from "@/lib/visitors";
import { isAuthenticatedRequest } from "@/lib/adminSession";
import { getClientIp } from "@/lib/clientIp";
import { hashIp } from "@/lib/ipHash";

export const runtime = "nodejs";

// Cheap per-instance cooldown so a scripted client can't inflate stats.
const cooldown = new Map<string, number>();
const COOLDOWN_MS = 2_000;
const MAX_KEYS = 5_000;

function isCooledDown(ipHash: string): boolean {
  const now = Date.now();
  const last = cooldown.get(ipHash);
  if (last && now - last < COOLDOWN_MS) return true;
  if (cooldown.size >= MAX_KEYS) {
    // Drop the oldest half to bound memory.
    const entries = [...cooldown.entries()].sort((a, b) => a[1] - b[1]);
    for (let i = 0; i < Math.ceil(entries.length / 2); i++) cooldown.delete(entries[i][0]);
  }
  cooldown.set(ipHash, now);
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

    const ip = getClientIp(request.headers);
    const ipHash = hashIp(ip);
    if (ipHash && isCooledDown(ipHash)) {
      return NextResponse.json({ success: true }); // silently drop, don't signal rate limit to bots
    }

    const str = (v: unknown, max: number): string | null =>
      typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null;

    const engagement = body.engagement === true;
    const rawKind = typeof body.kind === "string" ? body.kind : null;
    const kind: "pageview" | "outbound" | "engagement" = engagement
      ? "engagement"
      : rawKind === "outbound"
        ? "outbound"
        : "pageview";

    const timeOnPageMs =
      typeof body.time_on_page_ms === "number" && Number.isFinite(body.time_on_page_ms)
        ? Math.max(0, Math.min(Math.round(body.time_on_page_ms), 86_400_000))
        : null;
    const maxScrollPct =
      typeof body.max_scroll_pct === "number" && Number.isFinite(body.max_scroll_pct)
        ? Math.max(0, Math.min(100, Math.round(body.max_scroll_pct)))
        : null;
    const meta = body.meta && typeof body.meta === "object" ? (body.meta as Record<string, unknown>) : null;

    const path = str(body.path, 500);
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
