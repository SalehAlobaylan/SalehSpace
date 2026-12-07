import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import {
  createHeroVolumeSnapshot,
  getAdminClippingsData,
} from "@/lib/commitStories";
import { storeStoryImage } from "@/lib/storyStorage";
import { locateBeaconsWithVision } from "@/lib/beaconLocator";
import type { HeroStatus } from "@/lib/commitStoryTypes";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const form = await request.formData();
    const file = form.get("file");
    const volumeLabel = String(form.get("volume_label") || "").trim() || "New Volume";
    const worldPrompt = String(form.get("world_prompt") || "").trim() || null;
    const statusRaw = String(form.get("status") || "draft").trim();
    const status: HeroStatus =
      statusRaw === "published" || statusRaw === "archived" ? statusRaw : "draft";
    const autoLocate = form.get("auto_locate") !== "false";
    const storyIdsRaw = form.get("story_ids");

    let selectedIds: string[] = [];
    if (typeof storyIdsRaw === "string" && storyIdsRaw.trim()) {
      try {
        const parsed = JSON.parse(storyIdsRaw);
        if (Array.isArray(parsed)) {
          selectedIds = parsed.filter((x): x is string => typeof x === "string" && x.trim().length > 0);
        }
      } catch {
        // ignore malformed story_ids
      }
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Image file is required" }, { status: 400 });
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.length === 0) {
      return NextResponse.json({ error: "Uploaded file is empty" }, { status: 400 });
    }
    if (bytes.length > 18 * 1024 * 1024) {
      return NextResponse.json({ error: "Image must be under 18MB" }, { status: 413 });
    }

    const mimeType =
      file.type && file.type.startsWith("image/") ? file.type : "image/png";
    const ext = mimeType.includes("jpeg") || mimeType.includes("jpg")
      ? "jpg"
      : mimeType.includes("webp")
        ? "webp"
        : "png";

    const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const key = `heroes/volume-${stamp}.${ext}`;
    const stored = await storeStoryImage(key, bytes, mimeType);

    const { stories } = await getAdminClippingsData();
    const volumeStories =
      selectedIds.length > 0
        ? stories.filter((s) => selectedIds.includes(s.id))
        : stories.slice(0, 7);

    let beacons = {};
    let locatorProvider = "skipped";
    if (autoLocate && volumeStories.length > 0) {
      const located = await locateBeaconsWithVision(
        { data: bytes.toString("base64"), mimeType },
        volumeStories
      );
      beacons = located.beacons;
      locatorProvider = located.provider;
    }

    const hero = await createHeroVolumeSnapshot({
      image_url: stored.url,
      volume_label: volumeLabel,
      status,
      world_prompt: worldPrompt,
      beacons,
      stories: volumeStories,
    });

    if (status === "published") {
      revalidatePath("/en");
      revalidatePath("/ar");
      revalidatePath("/api/stories");
    }

    return NextResponse.json({
      ok: true,
      storage: stored.backend,
      locatorProvider,
      hero,
    });
  } catch (error) {
    console.error("POST /api/admin/clippings/upload failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload failed" },
      { status: 500 }
    );
  }
}
