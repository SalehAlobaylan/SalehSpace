import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { updateHeroVolumeMeta } from "@/lib/commitStories";
import type { BeaconMap, HeroStatus } from "@/lib/commitStoryTypes";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  if (!(await isAdminAuthenticated(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      heroId?: string;
      beacons?: BeaconMap;
      volume_label?: string | null;
      status?: HeroStatus;
      world_prompt?: string | null;
    };

    if (!body.heroId) {
      return NextResponse.json({ error: "heroId is required" }, { status: 400 });
    }

    const updated = await updateHeroVolumeMeta(body.heroId, {
      beacons: body.beacons,
      volume_label: body.volume_label,
      status: body.status,
      world_prompt: body.world_prompt,
    });

    if (!updated) {
      return NextResponse.json({ error: "Volume not found" }, { status: 404 });
    }

    revalidatePath("/en");
    revalidatePath("/ar");
    revalidatePath("/api/stories");

    return NextResponse.json({ ok: true, hero: updated });
  } catch (error) {
    console.error("PATCH /api/admin/clippings/beacons failed:", error);
    return NextResponse.json(
      { error: "Failed to save volume beacons" },
      { status: 500 }
    );
  }
}
