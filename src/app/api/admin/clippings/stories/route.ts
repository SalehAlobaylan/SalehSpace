import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import {
  deleteCommitStory,
  getAdminClippingsData,
  getStoryById,
  updateCommitStoryContent,
} from "@/lib/commitStories";
import {
  fetchCommitContext,
  fetchGithubRepoContext,
  normalizeAndTranslateClipping,
  type RepoContextSummary,
} from "@/lib/clippingEnricher";

export const dynamic = "force-dynamic";

function revalidateClippingsPages() {
  revalidatePath("/en");
  revalidatePath("/ar");
  revalidatePath("/api/stories");
}

/**
 * PATCH /api/admin/clippings/stories
 * Manually save edited EN / AR copy, taglines, and highlights for a clipping.
 */
export async function PATCH(request: Request) {
  if (!(await isAdminAuthenticated(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      storyId?: string;
      project_name?: string | null;
      project_name_ar?: string | null;
      project_tagline?: string | null;
      project_tagline_ar?: string | null;
      title?: string;
      explanation?: string;
      title_ar?: string | null;
      explanation_ar?: string | null;
      highlights?: string[];
      highlights_ar?: string[];
      is_skipped?: boolean;
    };

    if (!body.storyId) {
      return NextResponse.json({ error: "storyId is required" }, { status: 400 });
    }

    const updated = await updateCommitStoryContent(body.storyId, {
      project_name: body.project_name,
      project_name_ar: body.project_name_ar,
      project_tagline: body.project_tagline,
      project_tagline_ar: body.project_tagline_ar,
      title: body.title,
      explanation: body.explanation,
      title_ar: body.title_ar,
      explanation_ar: body.explanation_ar,
      highlights: body.highlights,
      highlights_ar: body.highlights_ar,
      is_skipped: body.is_skipped,
    });

    if (!updated) {
      return NextResponse.json({ error: "Clipping not found" }, { status: 404 });
    }

    revalidateClippingsPages();
    return NextResponse.json({ ok: true, story: updated });
  } catch (error) {
    console.error("PATCH /api/admin/clippings/stories failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to save clipping" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/clippings/stories
 * Analyze GitHub repo PRODUCT.md/README + commit context and auto-normalize EN + AR.
 */
export async function POST(request: Request) {
  if (!(await isAdminAuthenticated(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      storyId?: string;
      all?: boolean;
      onlyMissing?: boolean;
    };

    if (body.storyId) {
      const story = await getStoryById(body.storyId);
      if (!story) {
        return NextResponse.json({ error: "Clipping not found" }, { status: 404 });
      }
      const [repoCtx, commitCtx] = await Promise.all([
        fetchGithubRepoContext(story.repo_name, story.is_private),
        fetchCommitContext(story.repo_name, story.commit_shas, story.is_private),
      ]);
      const normalized = await normalizeAndTranslateClipping(
        story,
        repoCtx,
        commitCtx
      );
      const updated = await updateCommitStoryContent(story.id, {
        project_name: normalized.project_name,
        project_name_ar: normalized.project_name_ar,
        project_tagline: normalized.project_tagline,
        project_tagline_ar: normalized.project_tagline_ar,
        title: normalized.title,
        explanation: normalized.explanation,
        title_ar: normalized.title_ar,
        explanation_ar: normalized.explanation_ar,
        highlights: normalized.highlights,
        highlights_ar: normalized.highlights_ar,
      });

      revalidateClippingsPages();
      return NextResponse.json({
        ok: true,
        provider: normalized.provider,
        repoContextUsed: Boolean(
          repoCtx?.productDocExcerpt || repoCtx?.readmeExcerpt || repoCtx?.description
        ),
        story: updated,
      });
    }

    if (body.all) {
      const { stories } = await getAdminClippingsData();
      const targets = body.onlyMissing
        ? stories.filter(
            (s) => !s.title_ar || !s.explanation_ar || !s.project_tagline_ar
          )
        : stories;

      const repoCache = new Map<string, RepoContextSummary | null>();
      const updatedStories = [];
      let lastProvider = "";

      for (const story of targets) {
        const cacheKey = `${story.repo_name}:${story.is_private ? "1" : "0"}`;
        if (!repoCache.has(cacheKey)) {
          repoCache.set(
            cacheKey,
            await fetchGithubRepoContext(story.repo_name, story.is_private)
          );
        }
        const repoCtx = repoCache.get(cacheKey) ?? null;
        const commitCtx = await fetchCommitContext(
          story.repo_name,
          story.commit_shas,
          story.is_private
        );
        const normalized = await normalizeAndTranslateClipping(
          story,
          repoCtx,
          commitCtx
        );
        lastProvider = normalized.provider;
        const updated = await updateCommitStoryContent(story.id, {
          project_name: normalized.project_name,
          project_name_ar: normalized.project_name_ar,
          project_tagline: normalized.project_tagline,
          project_tagline_ar: normalized.project_tagline_ar,
          title: normalized.title,
          explanation: normalized.explanation,
          title_ar: normalized.title_ar,
          explanation_ar: normalized.explanation_ar,
          highlights: normalized.highlights,
          highlights_ar: normalized.highlights_ar,
        });
        if (updated) updatedStories.push(updated);
      }

      revalidateClippingsPages();
      return NextResponse.json({
        ok: true,
        provider: lastProvider,
        updatedCount: updatedStories.length,
        stories: updatedStories,
      });
    }

    return NextResponse.json(
      { error: "Provide storyId or { all: true }" },
      { status: 400 }
    );
  } catch (error) {
    console.error("POST /api/admin/clippings/stories failed:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to normalize clippings",
      },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/clippings/stories
 * Permanently removes a clipping and cleans up any beacon referencing it.
 */
export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json().catch(() => ({}))) as { storyId?: string };
    if (!body.storyId) {
      return NextResponse.json({ error: "storyId is required" }, { status: 400 });
    }
    const removed = await deleteCommitStory(body.storyId);
    if (!removed) {
      return NextResponse.json({ error: "Clipping not found" }, { status: 404 });
    }
    revalidateClippingsPages();
    return NextResponse.json({ ok: true, storyId: body.storyId });
  } catch (error) {
    console.error("DELETE /api/admin/clippings/stories failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete clipping" },
      { status: 500 }
    );
  }
}
