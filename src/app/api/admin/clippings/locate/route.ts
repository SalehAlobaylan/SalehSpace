import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import {
  getAdminClippingsData,
  getHeroById,
  updateHeroVolumeMeta,
} from "@/lib/commitStories";
import { locateBeaconsWithVision } from "@/lib/beaconLocator";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      heroId?: string;
      preserveManual?: boolean;
      storyIds?: string[];
    };

    if (!body.heroId) {
      return NextResponse.json({ error: "heroId is required" }, { status: 400 });
    }

    const hero = await getHeroById(body.heroId);
    if (!hero) {
      return NextResponse.json({ error: "Volume not found" }, { status: 404 });
    }

    const { stories } = await getAdminClippingsData();

    // Scope Vision auto-detection to explicitly requested stories, or only the
    // clippings already placed on this Volume (so new commits never get forced
    // onto an older drawing).
    let targetStories = stories;
    if (Array.isArray(body.storyIds) && body.storyIds.length > 0) {
      const allowed = new Set(body.storyIds);
      targetStories = stories.filter((s) => allowed.has(s.id));
    } else if (hero.beacons && Object.keys(hero.beacons).length > 0) {
      const existingIds = new Set(Object.keys(hero.beacons));
      const matched = stories.filter((s) => existingIds.has(s.id));
      if (matched.length > 0) targetStories = matched;
    }

    const { beacons: detected, provider } = await locateBeaconsWithVision(
      hero.image_url,
      targetStories
    );

    const merged = { ...detected };
    if (body.preserveManual && hero.beacons) {
      for (const [id, pin] of Object.entries(hero.beacons)) {
        if (pin.source === "manual" && targetStories.some((s) => s.id === id)) {
          merged[id] = pin;
        }
      }
    }

    const updated = await updateHeroVolumeMeta(hero.id, { beacons: merged });
    revalidatePath("/en");
    revalidatePath("/ar");

    return NextResponse.json({
      ok: true,
      provider,
      hero: updated,
    });
  } catch (error) {
    console.error("POST /api/admin/clippings/locate failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Auto-locate failed" },
      { status: 500 }
    );
  }
}
