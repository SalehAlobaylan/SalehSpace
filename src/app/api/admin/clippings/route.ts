import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { getAdminClippingsData } from "@/lib/commitStories";
import { buildVolumeCreativePrompt } from "@/lib/beaconLocator";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!(await isAdminAuthenticated(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const customVibe = searchParams.get("vibe");
    const data = await getAdminClippingsData();
    const suggestedPrompt = buildVolumeCreativePrompt(data.stories, customVibe);
    return NextResponse.json({
      ...data,
      suggestedPrompt,
    });
  } catch (error) {
    console.error("GET /api/admin/clippings failed:", error);
    return NextResponse.json(
      { error: "Failed to load admin clippings data" },
      { status: 500 }
    );
  }
}
