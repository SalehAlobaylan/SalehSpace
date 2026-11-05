import { NextResponse } from "next/server";

import { getAdminStats } from "@/lib/adminStats";
import { isAuthenticatedRequest } from "@/lib/adminSession";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    if (!isAuthenticatedRequest(request)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(request.url);
    const days = Number(url.searchParams.get("days") ?? "30");
    const stats = await getAdminStats(Number.isFinite(days) ? days : 30);

    return NextResponse.json(stats);
  } catch (error) {
    console.error("Admin stats error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
