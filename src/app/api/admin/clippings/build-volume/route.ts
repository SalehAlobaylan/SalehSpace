import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { buildNextVolumeAutomated } from "@/lib/volumeBuilder";
import type { HeroStatus } from "@/lib/commitStoryTypes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      volumeLabel?: string;
      customVibe?: string;
      storyIds?: string[];
      maxStories?: number;
      candidateCount?: number;
      normalizeMissingAr?: boolean;
      status?: HeroStatus;
      allowFallback?: boolean;
    };

    const result = await buildNextVolumeAutomated({
      volumeLabel: body.volumeLabel,
      customVibe: body.customVibe,
      storyIds: Array.isArray(body.storyIds) ? body.storyIds : undefined,
      maxStories: body.maxStories,
      candidateCount: body.candidateCount,
      normalizeMissingAr: body.normalizeMissingAr,
      status: body.status ?? "draft",
      allowFallback: body.allowFallback ?? false,
    });

    if (result.hero.status === "published") {
      revalidatePath("/en");
      revalidatePath("/ar");
      revalidatePath("/api/stories");
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/admin/clippings/build-volume failed:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Automated volume build failed",
      },
      { status: 500 }
    );
  }
}
