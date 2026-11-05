import { NextResponse } from "next/server";

import { getVisitorStats, trackVisitor } from "@/lib/visitors";
import { isAuthenticatedRequest } from "@/lib/adminSession";
import { maskIp } from "@/lib/clientIp";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    let body: { path?: string | null; referrer?: string | null } = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const path =
      typeof body.path === "string" && body.path.length <= 500 ? body.path : null;
    const referrer =
      typeof body.referrer === "string" && body.referrer.length <= 1000
        ? body.referrer
        : null;

    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    trackVisitor(request.headers, { path, referrer }).catch((error) =>
      console.error("Visitor tracking error:", error)
    );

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

    return NextResponse.json({
      ...stats,
      recentVisitors: stats.recentVisitors.map((v) => ({
        ...v,
        ip_address: maskIp(v.ip_address),
      })),
    });
  } catch (error) {
    console.error("Visitor stats error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
