import { NextResponse } from "next/server";

import { getPublicStoriesPayload } from "@/lib/commitStories";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = Number(searchParams.get("limit") ?? "18");
    const heroLimit = Number(searchParams.get("heroes") ?? "12");

    const payload = await getPublicStoriesPayload(
      Number.isFinite(limit) ? limit : 18,
      Number.isFinite(heroLimit) ? heroLimit : 12
    );

    return NextResponse.json(payload);
  } catch (error) {
    console.error("GET /api/stories failed:", error);
    return NextResponse.json(
      { error: "Failed to load commit stories" },
      { status: 500 }
    );
  }
}
