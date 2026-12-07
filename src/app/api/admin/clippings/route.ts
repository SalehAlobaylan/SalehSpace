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
    const scope = searchParams.get("scope") || "all";
    const heroId = searchParams.get("heroId");
    const data = await getAdminClippingsData();

    const targetHero = heroId
      ? data.heroes.find((h) => h.id === heroId) ?? data.heroes[0] ?? null
      : data.heroes[0] ?? null;
    const mappedIds = new Set(Object.keys(targetHero?.beacons || {}));

    let promptStories = data.stories;
    if (scope === "unplaced") {
      const unplaced = data.stories.filter((s) => !mappedIds.has(s.id));
      if (unplaced.length > 0) promptStories = unplaced;
    } else if (scope === "mapped") {
      const mapped = data.stories.filter((s) => mappedIds.has(s.id));
      if (mapped.length > 0) promptStories = mapped;
    }

    const suggestedPrompt = buildVolumeCreativePrompt(promptStories, customVibe);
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
