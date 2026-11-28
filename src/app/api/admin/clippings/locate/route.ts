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
    };

    if (!body.heroId) {
      return NextResponse.json({ error: "heroId is required" }, { status: 400 });
    }

    const hero = await getHeroById(body.heroId);
    if (!hero) {
      return NextResponse.json({ error: "Volume not found" }, { status: 404 });
    }

    const { stories } = await getAdminClippingsData();
    const { beacons: detected, provider } = await locateBeaconsWithVision(
      hero.image_url,
      stories
    );

    const merged = { ...detected };
    if (body.preserveManual && hero.beacons) {
      for (const [id, pin] of Object.entries(hero.beacons)) {
        if (pin.source === "manual") {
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
