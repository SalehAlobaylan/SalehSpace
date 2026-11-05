import { NextResponse } from "next/server";

import { getDbOrNull } from "@/lib/db";

export const runtime = "nodejs";

const RETENTION_DAYS = 90;

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false; // fail closed
  const url = new URL(request.url);
  const querySecret = url.searchParams.get("secret");
  const header = request.headers.get("authorization") ?? "";
  const bearer = header.startsWith("Bearer ") ? header.slice(7).trim() : null;
  return querySecret === secret || bearer === secret;
}

export async function GET(request: Request) {
  try {
    if (!isAuthorized(request)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const db = getDbOrNull();
    if (!db) {
      return NextResponse.json({ pruned: 0, reason: "database not configured" });
    }

    const result = await db<{ count: bigint }[]>`
      DELETE FROM visit_events
      WHERE created_at < NOW() - (${RETENTION_DAYS} || ' days')::interval
      RETURNING 1
    `;

    return NextResponse.json({ pruned: Number(result.length), retentionDays: RETENTION_DAYS });
  } catch (error) {
    console.error("Prune visitors error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
