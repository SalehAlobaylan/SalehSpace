import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import {
  getAdminClippingsData,
  getHeroById,
  selectHeroVolumeCandidate,
} from "@/lib/commitStories";
import { locateBeaconsWithVision } from "@/lib/beaconLocator";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      heroId?: string;
      candidateId?: string;
      autoLocate?: boolean;
    };

    if (!body.heroId || !body.candidateId) {
      return NextResponse.json(
        { error: "heroId and candidateId are required" },
        { status: 400 }
      );
    }

    const existing = await getHeroById(body.heroId);
    if (!existing) {
      return NextResponse.json({ error: "Volume not found" }, { status: 404 });
    }

    const candidates = existing.world_state_ledger.candidates || [];
    const target = candidates.find(
      (c) =>
        c.id === body.candidateId ||
        c.label.toLowerCase() === body.candidateId!.toLowerCase()
    );
    if (!target) {
      return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
    }

    const hasSavedBeacons = Boolean(
      target.beacons && Object.keys(target.beacons).length > 0
    );

    let overrideBeacons = undefined;
    let locatorProvider = hasSavedBeacons ? "saved" : "kept";

    if (!hasSavedBeacons && body.autoLocate !== false) {
      try {
        const { stories } = await getAdminClippingsData();
        const mappedIds = new Set(Object.keys(existing.beacons || {}));
        const targetStories =
          mappedIds.size > 0
            ? stories.filter((s) => mappedIds.has(s.id))
            : stories.filter((s) => s.volume_id === existing.id);

        if (targetStories.length > 0) {
          const located = await locateBeaconsWithVision(
            target.image_url,
            targetStories
          );
          if (located.provider !== "fallback-spread") {
            overrideBeacons = located.beacons;
            locatorProvider = located.provider;
          }
        }
      } catch (err) {
        console.warn("Candidate switch auto-locate skipped:", err);
      }
    }

    const selected = await selectHeroVolumeCandidate(
      body.heroId,
      target.id,
      overrideBeacons
    );
    if (!selected) {
      return NextResponse.json(
        { error: "Failed to switch candidate" },
        { status: 500 }
      );
    }

    if (selected.hero.status === "published") {
      revalidatePath("/en");
      revalidatePath("/ar");
      revalidatePath("/api/stories");
    }

    return NextResponse.json({
      ok: true,
      hero: selected.hero,
      candidate: selected.candidate,
      locatorProvider,
    });
  } catch (error) {
    console.error("POST /api/admin/clippings/candidates failed:", error);
    return NextResponse.json(
      { error: "Failed to select mural candidate" },
      { status: 500 }
    );
  }
}
