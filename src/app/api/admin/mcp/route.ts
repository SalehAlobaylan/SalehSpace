import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminStats } from "@/lib/adminStats";
import {
  buildVolumeCreativePrompt,
  locateBeaconsWithVision,
  resolveBeaconCollisions,
} from "@/lib/beaconLocator";
import {
  fetchCommitContext,
  fetchGithubRepoContext,
  normalizeAndTranslateClipping,
  type RepoContextSummary,
} from "@/lib/clippingEnricher";
import {
  createHeroVolumeSnapshot,
  deleteCommitStory,
  deleteHeroVolume,
  getAdminClippingsData,
  getHeroById,
  getRepoActivityStats,
  getRepoFetchPolicy,
  getStoryById,
  renumberHeroVolumes,
  replaceHeroVolumeImage,
  sanitizeBeaconMap,
  saveRepoFetchPolicy,
  selectHeroVolumeCandidate,
  updateCommitStoryContent,
  updateHeroVolumeMeta,
  upsertHeroVolumeCandidates,
} from "@/lib/commitStories";
import type {
  BeaconMap,
  CommitStory,
  HeroSnapshot,
  HeroStatus,
  MuralCandidate,
} from "@/lib/commitStoryTypes";
import { verifyMcpRequest } from "@/lib/mcpAuth";
import {
  evaluateRepoPolicy,
  normalizeRepoKey,
  sanitizeRepoFetchPolicy,
} from "@/lib/repoSources";
import { getR2Config, storeStoryImage } from "@/lib/storyStorage";
import { buildNextVolumeAutomated } from "@/lib/volumeBuilder";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(value: string | undefined | null): value is string {
  return Boolean(value && UUID_RE.test(value.trim()));
}

function revalidateClippingsPages() {
  try {
    revalidatePath("/en");
    revalidatePath("/ar");
    revalidatePath("/api/stories");
  } catch {
    // Non-fatal outside request revalidation contexts
  }
}

function jsonContent(payload: unknown, isError = false) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(payload, null, 2) }],
    ...(isError ? { isError: true } : {}),
  };
}

function errorContent(message: string, details?: Record<string, unknown>) {
  return jsonContent(
    { error: message, ...(details ? { details } : {}) },
    true
  );
}

function isArReady(story: CommitStory): boolean {
  return Boolean(story.title_ar?.trim() && story.explanation_ar?.trim());
}

function buildFeaturedVolumesMap(
  heroes: HeroSnapshot[],
  stories: CommitStory[]
): Map<string, number[]> {
  const map = new Map<string, number[]>();
  const activeHeroes = heroes.filter((h) => h.status !== "archived");
  for (const h of activeHeroes) {
    const beaconIds = new Set(Object.keys(h.beacons || {}));
    for (const s of stories) {
      if (beaconIds.has(s.id) || s.volume_id === h.id) {
        const list = map.get(s.id) ?? [];
        if (!list.includes(h.version)) list.push(h.version);
        map.set(s.id, list);
      }
    }
  }
  return map;
}

function compactStory(
  story: CommitStory,
  placedVolumeVersions: number[],
  featuredVolumeVersions: number[],
  includeSceneSpec = false
) {
  return {
    id: story.id,
    repo_name: story.repo_name,
    is_private: story.is_private,
    is_skipped: story.is_skipped,
    project_name: story.project_name,
    project_name_ar: story.project_name_ar,
    project_tagline: story.project_tagline,
    project_tagline_ar: story.project_tagline_ar,
    title: story.title,
    title_ar: story.title_ar,
    explanation: story.explanation,
    explanation_ar: story.explanation_ar,
    highlights: story.highlights,
    highlights_ar: story.highlights_ar,
    category: story.category,
    significance: story.significance,
    hero_landmark: story.hero_landmark,
    volume_id: story.volume_id,
    committed_at: story.committed_at,
    ar_ready: isArReady(story),
    placed_on_versions: placedVolumeVersions,
    featured_on_versions: featuredVolumeVersions,
    is_unassigned: !story.is_skipped && featuredVolumeVersions.length === 0,
    ...(includeSceneSpec ? { scene_spec: story.scene_spec } : {}),
  };
}

async function resolveTargetHero(
  heroId?: string,
  version?: number
): Promise<{ hero: HeroSnapshot | null; error?: string }> {
  if (heroId !== undefined) {
    if (!isValidUuid(heroId)) {
      return {
        hero: null,
        error: `Invalid heroId "${heroId}". Expected a UUID (or pass numeric "version" instead).`,
      };
    }
    const found = await getHeroById(heroId.trim());
    if (!found) {
      return { hero: null, error: `Volume with heroId "${heroId}" not found.` };
    }
    return { hero: found };
  }

  const data = await getAdminClippingsData();
  if (version !== undefined) {
    const found = data.heroes.find((h) => h.version === version) ?? null;
    if (!found) {
      return {
        hero: null,
        error: `Volume v${version} not found. Available versions: ${data.heroes.map((h) => h.version).join(", ") || "none"}.`,
      };
    }
    return { hero: found };
  }

  if (!data.heroes[0]) {
    return { hero: null, error: "No mural volumes exist yet." };
  }
  return { hero: data.heroes[0] };
}

function isBlockedHostname(hostname: string): boolean {
  const host = hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return true;
  }
  // IPv4 private / loopback / link-local / metadata ranges
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    ) {
      return true;
    }
  }
  // IPv6 ULA / link-local
  if (host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80:")) {
    return true;
  }
  return false;
}

function detectImageTypeFromBytes(
  buf: Buffer
): { mimeType: string; ext: "png" | "jpg" | "webp" } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { mimeType: "image/png", ext: "png" };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mimeType: "image/jpeg", ext: "jpg" };
  }
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mimeType: "image/webp", ext: "webp" };
  }
  return null;
}

async function loadAndValidateMuralImage(input: {
  imageUrl?: string;
  imageBase64?: string;
}): Promise<
  | { ok: true; bytes: Buffer; mimeType: string; ext: "png" | "jpg" | "webp" }
  | { ok: false; error: string }
> {
  const { imageUrl, imageBase64 } = input;
  if (!imageUrl && !imageBase64) {
    return { ok: false, error: "Provide either imageUrl or imageBase64." };
  }

  // Guard against Vercel read-only filesystem when R2 isn't configured
  if (process.env.VERCEL === "1" && !getR2Config()) {
    return {
      ok: false,
      error:
        "Cloudflare R2 storage (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL) is not configured in Vercel. Local public/ fallback is read-only on Vercel.",
    };
  }

  let bytes: Buffer;
  if (imageUrl) {
    let parsed: URL;
    try {
      parsed = new URL(imageUrl);
    } catch {
      return { ok: false, error: "Invalid imageUrl." };
    }
    if (parsed.protocol !== "https:" || isBlockedHostname(parsed.hostname)) {
      return {
        ok: false,
        error:
          "imageUrl must be a public HTTPS URL (localhost and private IP ranges are blocked).",
      };
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const res = await fetch(imageUrl, {
        signal: controller.signal,
        headers: { "User-Agent": "SalehSpace-AdminMCP/1.0" },
      });
      if (!res.ok) {
        return { ok: false, error: `Failed to fetch imageUrl (HTTP ${res.status}).` };
      }
      bytes = Buffer.from(await res.arrayBuffer());
    } finally {
      clearTimeout(timer);
    }
  } else {
    const cleanB64 = imageBase64!
      .replace(/^data:image\/[a-z+.-]+;base64,/i, "")
      .trim();
    bytes = Buffer.from(cleanB64, "base64");
    if (bytes.length > 3.2 * 1024 * 1024) {
      return {
        ok: false,
        error:
          "imageBase64 exceeds 3.2 MB raw limit. Upload the image to a host and pass imageUrl instead.",
      };
    }
  }

  if (bytes.length === 0 || bytes.length > 18 * 1024 * 1024) {
    return { ok: false, error: "Image size must be between 1 byte and 18 MB." };
  }

  const detected = detectImageTypeFromBytes(bytes);
  if (!detected) {
    return {
      ok: false,
      error:
        "Unsupported or corrupt image data. Only PNG, JPEG, and WebP images are accepted.",
    };
  }

  return { ok: true, bytes, mimeType: detected.mimeType, ext: detected.ext };
}

function createSalehSpaceAdminMcpServer() {
  const server = new McpServer({
    name: "salehspace-admin",
    version: "1.0.0",
  });

  // 1. Inspect Clippings Studio Overview
  server.registerTool(
    "get_clippings_overview",
    {
      description:
        "Inspect SalehSpace Clippings Studio state: all mural volumes, placed vs. unplaced counts, Arabic translation readiness, and filtered clippings.",
      inputSchema: {
        heroId: z.string().optional().describe("Optional Volume UUID (defaults to latest volume)"),
        version: z.number().int().positive().optional().describe("Optional Volume version number (e.g. 2 for Vol. 2)"),
        filter: z
          .enum(["all", "unassigned", "placed", "unplaced", "missing_ar", "skipped"])
          .optional()
          .default("all"),
        repo: z.string().optional().describe("Optional case-insensitive repo name filter"),
        limit: z.number().int().min(1).max(60).optional().default(30),
        includeSceneSpec: z.boolean().optional().default(false),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ heroId, version, filter, repo, limit, includeSceneSpec }) => {
      try {
        const data = await getAdminClippingsData();
        const { hero: targetHero, error } =
          heroId !== undefined || version !== undefined
            ? await resolveTargetHero(heroId, version)
            : { hero: data.heroes[0] ?? null };
        if (error) return errorContent(error);

        const targetBeaconIds = new Set(Object.keys(targetHero?.beacons ?? {}));
        const placedMap = new Map<string, number[]>();
        for (const h of data.heroes) {
          for (const sid of Object.keys(h.beacons || {})) {
            const list = placedMap.get(sid) ?? [];
            list.push(h.version);
            placedMap.set(sid, list);
          }
        }
        const featuredMap = buildFeaturedVolumesMap(data.heroes, data.stories);

        const repoNeedle = repo?.trim().toLowerCase() || "";
        const filtered = data.stories.filter((s) => {
          if (repoNeedle && !s.repo_name.toLowerCase().includes(repoNeedle)) {
            return false;
          }
          if (filter === "unassigned") {
            return !s.is_skipped && (featuredMap.get(s.id)?.length ?? 0) === 0;
          }
          if (filter === "placed") return targetBeaconIds.has(s.id);
          if (filter === "unplaced") return !s.is_skipped && !targetBeaconIds.has(s.id);
          if (filter === "missing_ar") return !isArReady(s);
          if (filter === "skipped") return s.is_skipped;
          return true;
        });

        const placedCount = data.stories.filter((s) => targetBeaconIds.has(s.id)).length;
        const unassignedCount = data.stories.filter(
          (s) => !s.is_skipped && (featuredMap.get(s.id)?.length ?? 0) === 0
        ).length;
        const skippedCount = data.stories.filter((s) => s.is_skipped).length;
        const arReadyCount = data.stories.filter(isArReady).length;

        return jsonContent({
          activeVolume: targetHero
            ? {
                id: targetHero.id,
                version: targetHero.version,
                volume_label: targetHero.volume_label,
                status: targetHero.status,
                image_url: targetHero.image_url,
                beaconCount: Object.keys(targetHero.beacons).length,
                beacons: targetHero.beacons,
                world_prompt: targetHero.world_prompt,
              }
            : null,
          summary: {
            totalStories: data.totalStories,
            returnedStories: Math.min(filtered.length, limit),
            onActiveMural: placedCount,
            unplacedOnActiveMural: data.stories.length - placedCount,
            unassignedCount,
            skippedCount,
            arReadyCount,
            missingArCount: data.stories.length - arReadyCount,
            totalVolumes: data.heroes.length,
          },
          volumes: data.heroes.map((h) => ({
            id: h.id,
            version: h.version,
            volume_label: h.volume_label,
            status: h.status,
            beaconCount: Object.keys(h.beacons).length,
            story_count: h.story_count,
            image_url: h.image_url,
            created_at: h.created_at,
          })),
          stories: filtered
            .slice(0, limit)
            .map((s) =>
              compactStory(
                s,
                placedMap.get(s.id) ?? [],
                featuredMap.get(s.id) ?? [],
                includeSceneSpec
              )
            ),
        });
      } catch (err) {
        return errorContent(
          err instanceof Error ? err.message : "Failed to load Clippings Studio overview"
        );
      }
    }
  );

  // 2. Get Single Clipping
  server.registerTool(
    "get_clipping",
    {
      description:
        "Fetch full details of a single clipping by UUID, including EN/AR copy, highlights, and its beacon placement across volumes.",
      inputSchema: {
        storyId: z.string().describe("Clipping UUID"),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ storyId }) => {
      if (!isValidUuid(storyId)) {
        return errorContent(`Invalid storyId "${storyId}". Expected a UUID.`);
      }
      try {
        const [story, data] = await Promise.all([
          getStoryById(storyId.trim()),
          getAdminClippingsData(),
        ]);
        if (!story) return errorContent(`Clipping "${storyId}" not found.`);

        const placements = data.heroes
          .filter((h) => Boolean(h.beacons[story.id]))
          .map((h) => ({
            heroId: h.id,
            version: h.version,
            volume_label: h.volume_label,
            status: h.status,
            beacon: h.beacons[story.id],
          }));

        return jsonContent({
          story,
          ar_ready: isArReady(story),
          placements,
        });
      } catch (err) {
        return errorContent(err instanceof Error ? err.message : "Failed to fetch clipping");
      }
    }
  );

  // 3. Creative Director Prompt Builder
  server.registerTool(
    "get_creative_prompt",
    {
      description:
        "Generate the Creative Director panoramic mural prompt for unplaced, placed, all, or explicit clipping IDs, with an optional custom world vibe.",
      inputSchema: {
        scope: z
          .enum(["unassigned", "unplaced", "placed", "all"])
          .optional()
          .default("unassigned")
          .describe("'unassigned' (default) picks only non-skipped clippings never featured in any non-archived volume"),
        heroId: z.string().optional(),
        version: z.number().int().positive().optional(),
        storyIds: z.array(z.string()).optional().describe("Optional explicit clipping UUIDs to include"),
        customVibe: z.string().max(400).optional().describe("Optional custom world setting & vibe override"),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ scope, heroId, version, storyIds, customVibe }) => {
      try {
        const data = await getAdminClippingsData();
        const { hero: targetHero, error } =
          heroId !== undefined || version !== undefined
            ? await resolveTargetHero(heroId, version)
            : { hero: data.heroes[0] ?? null };
        if (error) return errorContent(error);

        let selected: CommitStory[];
        if (storyIds && storyIds.length > 0) {
          const invalid = storyIds.filter((id) => !isValidUuid(id));
          if (invalid.length > 0) {
            return errorContent("One or more storyIds are not valid UUIDs.", { invalid });
          }
          const wanted = new Set(storyIds.map((id) => id.trim()));
          selected = data.stories.filter((s) => wanted.has(s.id));
        } else {
          const mappedIds = new Set(Object.keys(targetHero?.beacons ?? {}));
          const featuredMap = buildFeaturedVolumesMap(data.heroes, data.stories);
          if (scope === "unassigned") {
            selected = data.stories.filter(
              (s) => !s.is_skipped && (featuredMap.get(s.id)?.length ?? 0) === 0
            );
          } else if (scope === "unplaced") {
            selected = data.stories.filter((s) => !s.is_skipped && !mappedIds.has(s.id));
          } else if (scope === "placed") {
            selected = data.stories.filter((s) => mappedIds.has(s.id));
          } else {
            selected = data.stories.filter((s) => !s.is_skipped);
          }
        }

        if (selected.length === 0) {
          return errorContent(`No stories matched scope "${scope}".`);
        }

        const prompt = buildVolumeCreativePrompt(selected, customVibe);
        return jsonContent({
          scope: storyIds?.length ? "explicit" : scope,
          volumeVersion: targetHero?.version ?? null,
          totalMatchingStories: selected.length,
          includedInPromptCount: Math.min(selected.length, 8),
          includedStories: selected.slice(0, 8).map((s) => ({
            id: s.id,
            repo_name: s.repo_name,
            title: s.title,
          })),
          prompt,
        });
      } catch (err) {
        return errorContent(err instanceof Error ? err.message : "Failed to build creative prompt");
      }
    }
  );

  // 4. Normalize & Translate Clippings (Timeout-Safe Batching)
  server.registerTool(
    "normalize_clippings",
    {
      description:
        "Analyze GitHub repo docs (PRODUCT.md/README) and commit context to auto-normalize and translate EN + AR copy. Uses safe batch limits (default 5, max 10) to avoid Vercel serverless timeouts.",
      inputSchema: {
        storyId: z.string().optional().describe("Normalize a single clipping by UUID"),
        storyIds: z.array(z.string()).max(10).optional().describe("Normalize an explicit batch of up to 10 UUIDs"),
        onlyMissing: z
          .boolean()
          .optional()
          .default(true)
          .describe("When running batch mode without storyIds, only process stories missing Arabic fields"),
        limit: z.number().int().min(1).max(10).optional().default(5),
      },
      annotations: { openWorldHint: true },
    },
    async ({ storyId, storyIds, onlyMissing, limit }) => {
      try {
        let targets: CommitStory[] = [];
        let remainingMissingArCount = 0;

        if (storyId) {
          if (!isValidUuid(storyId)) {
            return errorContent(`Invalid storyId "${storyId}". Expected a UUID.`);
          }
          const found = await getStoryById(storyId.trim());
          if (!found) return errorContent(`Clipping "${storyId}" not found.`);
          targets = [found];
        } else {
          const data = await getAdminClippingsData();
          if (storyIds && storyIds.length > 0) {
            const invalid = storyIds.filter((id) => !isValidUuid(id));
            if (invalid.length > 0) {
              return errorContent("One or more storyIds are not valid UUIDs.", { invalid });
            }
            const wanted = new Set(storyIds.map((id) => id.trim()));
            targets = data.stories.filter((s) => wanted.has(s.id)).slice(0, 10);
          } else {
            const pool = onlyMissing
              ? data.stories.filter(
                  (s) => !s.title_ar || !s.explanation_ar || !s.project_tagline_ar
                )
              : data.stories;
            targets = pool.slice(0, limit);
            remainingMissingArCount = Math.max(0, pool.length - targets.length);
          }
        }

        if (targets.length === 0) {
          return jsonContent({
            updatedCount: 0,
            failed: [],
            remainingMissingArCount: 0,
            message: "All matching clippings are already normalized and Arabic-ready.",
          });
        }

        const repoCache = new Map<string, RepoContextSummary | null>();
        const updated: Array<{ id: string; title: string; title_ar: string | null }> = [];
        const failed: Array<{ id: string; error: string }> = [];
        let lastProvider = "";

        for (const story of targets) {
          try {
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

            const saved = await updateCommitStoryContent(story.id, {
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
            if (saved) {
              updated.push({ id: saved.id, title: saved.title, title_ar: saved.title_ar });
            }
          } catch (err) {
            failed.push({
              id: story.id,
              error: err instanceof Error ? err.message : "Normalization failed",
            });
          }
        }

        if (updated.length > 0) revalidateClippingsPages();

        return jsonContent({
          provider: lastProvider || null,
          updatedCount: updated.length,
          updated,
          failed,
          remainingMissingArCount,
        });
      } catch (err) {
        return errorContent(err instanceof Error ? err.message : "Normalization failed");
      }
    }
  );

  // 5. Update Clipping Copy (EN + AR)
  server.registerTool(
    "update_clipping_copy",
    {
      description:
        "Edit English and/or Arabic copy, project name, taglines, and highlights (up to 4 items) for a single clipping.",
      inputSchema: {
        storyId: z.string().describe("Clipping UUID"),
        project_name: z.string().nullable().optional(),
        project_name_ar: z.string().nullable().optional(),
        project_tagline: z.string().nullable().optional(),
        project_tagline_ar: z.string().nullable().optional(),
        title: z.string().min(2).max(160).optional(),
        explanation: z.string().min(2).max(1500).optional(),
        title_ar: z.string().max(160).nullable().optional(),
        explanation_ar: z.string().max(1500).nullable().optional(),
        highlights: z.array(z.string()).max(4).optional(),
        highlights_ar: z.array(z.string()).max(4).optional(),
      },
      annotations: { idempotentHint: true },
    },
    async ({ storyId, ...patch }) => {
      if (!isValidUuid(storyId)) {
        return errorContent(`Invalid storyId "${storyId}". Expected a UUID.`);
      }
      try {
        const updated = await updateCommitStoryContent(storyId.trim(), patch);
        if (!updated) return errorContent(`Clipping "${storyId}" not found.`);
        revalidateClippingsPages();
        return jsonContent({ ok: true, story: updated, ar_ready: isArReady(updated) });
      } catch (err) {
        return errorContent(err instanceof Error ? err.message : "Failed to update clipping");
      }
    }
  );

  // 6. Delete Clipping
  server.registerTool(
    "delete_clipping",
    {
      description:
        "Permanently delete a clipping by UUID and transactionally remove its beacon from all mural volumes.",
      inputSchema: {
        storyId: z.string().describe("Clipping UUID to permanently delete"),
      },
      annotations: { destructiveHint: true },
    },
    async ({ storyId }) => {
      if (!isValidUuid(storyId)) {
        return errorContent(`Invalid storyId "${storyId}". Expected a UUID.`);
      }
      try {
        const removed = await deleteCommitStory(storyId.trim());
        if (!removed) return errorContent(`Clipping "${storyId}" not found.`);
        revalidateClippingsPages();
        return jsonContent({ deleted: true, storyId: storyId.trim() });
      } catch (err) {
        return errorContent(err instanceof Error ? err.message : "Failed to delete clipping");
      }
    }
  );

  // 7. Create New Volume from Image (URL or Base64, R2-Safe, Draft-First)
  server.registerTool(
    "create_volume_from_image",
    {
      description:
        "Create a new Living Mural Volume from an HTTPS imageUrl (recommended for Vercel) or small imageBase64 (<= 3.2 MB raw). Defaults to status='draft' and optionally runs Vision auto-locate.",
      inputSchema: {
        volume_label: z.string().min(1).max(80).describe("Display label, e.g. 'Vol. 3'"),
        imageUrl: z
          .string()
          .url()
          .optional()
          .describe("Public HTTPS URL of the mural image (PNG, JPEG, or WebP)"),
        imageBase64: z
          .string()
          .optional()
          .describe("Raw base64 image bytes (max ~3.2 MB raw to stay within Vercel's 4.5 MB JSON body limit)"),
        world_prompt: z.string().max(4000).optional(),
        status: z.enum(["draft", "published", "archived"]).optional().default("draft"),
        storyScope: z
          .enum(["unassigned", "unplaced", "latest", "explicit"])
          .optional()
          .default("unassigned")
          .describe("'unassigned' (default) picks only non-skipped clippings not yet featured in any non-archived volume"),
        storyIds: z.array(z.string()).optional().describe("Required when storyScope='explicit'"),
        maxStories: z.number().int().min(1).max(20).optional().default(12),
        autoLocate: z.boolean().optional().default(true),
        allowFallback: z
          .boolean()
          .optional()
          .default(false)
          .describe("If false, leaves beacons empty instead of saving a synthetic sine-wave spread when Vision APIs fail"),
      },
      annotations: { openWorldHint: true },
    },
    async ({
      volume_label,
      imageUrl,
      imageBase64,
      world_prompt,
      status,
      storyScope,
      storyIds,
      maxStories,
      autoLocate,
      allowFallback,
    }) => {
      try {
        const loaded = await loadAndValidateMuralImage({ imageUrl, imageBase64 });
        if (!loaded.ok) {
          return errorContent(loaded.error);
        }
        const { bytes } = loaded;
        const detected = { mimeType: loaded.mimeType, ext: loaded.ext };

        const data = await getAdminClippingsData();
        const featuredMap = buildFeaturedVolumesMap(data.heroes, data.stories);
        let volumeStories: CommitStory[] = [];
        if (storyScope === "explicit") {
          if (!storyIds || storyIds.length === 0) {
            return errorContent("storyIds is required when storyScope='explicit'.");
          }
          const invalid = storyIds.filter((id) => !isValidUuid(id));
          if (invalid.length > 0) {
            return errorContent("One or more storyIds are not valid UUIDs.", { invalid });
          }
          const wanted = new Set(storyIds.map((id) => id.trim()));
          volumeStories = data.stories.filter((s) => wanted.has(s.id));
        } else if (storyScope === "unassigned") {
          volumeStories = data.stories
            .filter((s) => !s.is_skipped && (featuredMap.get(s.id)?.length ?? 0) === 0)
            .slice(0, maxStories);
        } else if (storyScope === "unplaced") {
          const latestBeacons = new Set(Object.keys(data.heroes[0]?.beacons ?? {}));
          volumeStories = data.stories
            .filter((s) => !s.is_skipped && !latestBeacons.has(s.id))
            .slice(0, maxStories);
        } else {
          volumeStories = data.stories.filter((s) => !s.is_skipped).slice(0, maxStories);
        }

        const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
        const key = `heroes/volume-${stamp}.${detected.ext}`;
        const stored = await storeStoryImage(key, bytes, detected.mimeType);

        let beacons: BeaconMap = {};
        let locatorProvider = "skipped";
        let fallbackSkipped = false;
        if (autoLocate && volumeStories.length > 0) {
          const located = await locateBeaconsWithVision(
            { data: bytes.toString("base64"), mimeType: detected.mimeType },
            volumeStories
          );
          locatorProvider = located.provider;
          if (located.provider === "fallback-spread" && !allowFallback) {
            fallbackSkipped = true;
          } else {
            beacons = located.beacons;
          }
        }

        const hero = await createHeroVolumeSnapshot({
          image_url: stored.url,
          volume_label: volume_label.trim(),
          status,
          world_prompt: world_prompt?.trim() || null,
          beacons,
          stories: volumeStories,
        });

        if (status === "published") revalidateClippingsPages();

        return jsonContent({
          ok: true,
          storage: stored.backend,
          locatorProvider,
          fallbackSkipped,
          beaconCount: Object.keys(hero.beacons).length,
          hero,
        });
      } catch (err) {
        return errorContent(err instanceof Error ? err.message : "Failed to create volume");
      }
    }
  );

  // 8. Auto-Locate Beacons via Vision (Scoped, Dry-Run, Fallback-Safe)
  server.registerTool(
    "auto_locate_beacons",
    {
      description:
        "Run Vision beacon auto-detection on a Volume's mural. Protects against flooding a mural with all historical stories, preserves manual pins by default, supports dryRun, and refuses to save synthetic fallback-spread coordinates unless allowFallback=true.",
      inputSchema: {
        heroId: z.string().optional(),
        version: z.number().int().positive().optional(),
        scope: z
          .enum(["auto", "placed", "unplaced", "volume", "explicit"])
          .optional()
          .default("auto")
          .describe("'auto' uses placed stories if any exist on this volume, otherwise unplaced stories (capped at maxStories)"),
        storyIds: z.array(z.string()).optional().describe("Required when scope='explicit'"),
        maxStories: z.number().int().min(1).max(20).optional().default(13),
        preserveManual: z.boolean().optional().default(true),
        dryRun: z.boolean().optional().default(false),
        allowFallback: z.boolean().optional().default(false),
      },
      annotations: { openWorldHint: true },
    },
    async ({
      heroId,
      version,
      scope,
      storyIds,
      maxStories,
      preserveManual,
      dryRun,
      allowFallback,
    }) => {
      try {
        const { hero, error } = await resolveTargetHero(heroId, version);
        if (error || !hero) return errorContent(error || "Volume not found.");

        const data = await getAdminClippingsData();
        const existingBeaconIds = new Set(Object.keys(hero.beacons || {}));

        let resolvedScope = scope;
        if (resolvedScope === "auto") {
          resolvedScope = existingBeaconIds.size > 0 ? "placed" : "unplaced";
        }

        let targetStories: CommitStory[] = [];
        if (resolvedScope === "explicit") {
          if (!storyIds || storyIds.length === 0) {
            return errorContent("storyIds is required when scope='explicit'.");
          }
          const invalid = storyIds.filter((id) => !isValidUuid(id));
          if (invalid.length > 0) {
            return errorContent("One or more storyIds are not valid UUIDs.", { invalid });
          }
          const wanted = new Set(storyIds.map((id) => id.trim()));
          targetStories = data.stories.filter((s) => wanted.has(s.id));
        } else if (resolvedScope === "placed") {
          targetStories = data.stories.filter((s) => existingBeaconIds.has(s.id));
        } else if (resolvedScope === "volume") {
          targetStories = data.stories
            .filter((s) => s.volume_id === hero.id)
            .slice(0, maxStories);
        } else {
          // unplaced across this volume
          targetStories = data.stories
            .filter((s) => !existingBeaconIds.has(s.id))
            .slice(0, maxStories);
        }

        if (targetStories.length === 0) {
          return errorContent(`No stories found for scope "${resolvedScope}" on Vol. ${hero.version}.`);
        }

        const { beacons: detected, provider } = await locateBeaconsWithVision(
          hero.image_url,
          targetStories
        );

        if (provider === "fallback-spread" && !allowFallback) {
          return errorContent(
            "Vision providers (Gemini & OpenAI) were unavailable and returned a synthetic fallback-spread. Existing beacons were NOT overwritten. Pass allowFallback=true to save the spread anyway.",
            { provider, previewBeacons: detected }
          );
        }

        const merged: BeaconMap = { ...hero.beacons, ...detected };
        if (preserveManual && hero.beacons) {
          for (const [id, pin] of Object.entries(hero.beacons)) {
            if (pin.source === "manual") {
              merged[id] = pin;
            }
          }
        }
        const finalBeacons = resolveBeaconCollisions(merged);

        if (dryRun) {
          return jsonContent({
            dryRun: true,
            provider,
            scope: resolvedScope,
            targetedStoryCount: targetStories.length,
            beaconCount: Object.keys(finalBeacons).length,
            beacons: finalBeacons,
          });
        }

        const updated = await updateHeroVolumeMeta(hero.id, { beacons: finalBeacons });
        revalidateClippingsPages();

        return jsonContent({
          ok: true,
          provider,
          scope: resolvedScope,
          targetedStoryCount: targetStories.length,
          beaconCount: Object.keys(updated?.beacons ?? {}).length,
          hero: updated,
        });
      } catch (err) {
        return errorContent(err instanceof Error ? err.message : "Auto-locate failed");
      }
    }
  );

  // 9. Patch / Merge Volume Beacons & Metadata
  server.registerTool(
    "update_volume_beacons",
    {
      description:
        "Safely upsert or remove mural beacons (coordinates x, y in [0..1] and zoom in [1.3..3.0]) and/or update volume_label/world_prompt. Defaults to mode='merge' so existing beacons are never accidentally wiped, validates every storyId exists, and optionally runs collision repulsion.",
      inputSchema: {
        heroId: z.string().optional(),
        version: z.number().int().positive().optional(),
        mode: z.enum(["merge", "replace"]).optional().default("merge"),
        beacons: z
          .record(
            z.string(),
            z.object({
              x: z.number().min(0).max(1),
              y: z.number().min(0).max(1),
              zoom: z.number().min(1.3).max(3.0).optional().default(2.0),
              source: z.enum(["manual", "vision"]).optional().default("manual"),
            })
          )
          .optional()
          .describe("Map of storyId (UUID) -> beacon coordinates"),
        removeStoryIds: z.array(z.string()).optional().describe("Story UUIDs to unplace from this mural"),
        preventOverlap: z.boolean().optional().default(true),
        volume_label: z.string().max(80).nullable().optional(),
        world_prompt: z.string().max(4000).nullable().optional(),
      },
      annotations: { idempotentHint: true },
    },
    async ({
      heroId,
      version,
      mode,
      beacons,
      removeStoryIds,
      preventOverlap,
      volume_label,
      world_prompt,
    }) => {
      try {
        const { hero, error } = await resolveTargetHero(heroId, version);
        if (error || !hero) return errorContent(error || "Volume not found.");

        let nextBeacons: BeaconMap | undefined = undefined;
        if (beacons !== undefined || (removeStoryIds && removeStoryIds.length > 0)) {
          const data = await getAdminClippingsData();
          const validStoryIds = new Set(data.stories.map((s) => s.id));

          if (beacons) {
            const unknownIds = Object.keys(beacons).filter((id) => !validStoryIds.has(id));
            if (unknownIds.length > 0) {
              return errorContent(
                "Refused to place beacons for unknown story IDs.",
                { unknownIds }
              );
            }
          }

          const base: BeaconMap = mode === "replace" ? {} : { ...hero.beacons };
          if (beacons) {
            Object.assign(base, sanitizeBeaconMap(beacons));
          }
          if (removeStoryIds) {
            for (const rid of removeStoryIds) delete base[rid];
          }
          nextBeacons = preventOverlap ? resolveBeaconCollisions(base) : sanitizeBeaconMap(base);
        }

        const updated = await updateHeroVolumeMeta(hero.id, {
          ...(nextBeacons !== undefined ? { beacons: nextBeacons } : {}),
          ...(volume_label !== undefined ? { volume_label } : {}),
          ...(world_prompt !== undefined ? { world_prompt } : {}),
        });

        revalidateClippingsPages();
        return jsonContent({
          ok: true,
          beaconCount: Object.keys(updated?.beacons ?? {}).length,
          hero: updated,
        });
      } catch (err) {
        return errorContent(err instanceof Error ? err.message : "Failed to update volume beacons");
      }
    }
  );

  // 10. Publish / Draft / Archive Volume (with Pre-Flight Checks)
  server.registerTool(
    "set_volume_status",
    {
      description:
        "Change a Volume's status to 'draft', 'published', or 'archived' and revalidate public pages. When publishing, runs pre-flight checks (non-empty beacons and Arabic copy readiness) unless force=true.",
      inputSchema: {
        heroId: z.string().optional(),
        version: z.number().int().positive().optional(),
        status: z.enum(["draft", "published", "archived"]),
        force: z
          .boolean()
          .optional()
          .default(false)
          .describe("Bypass pre-flight publish blockers (e.g. 0 beacons or missing Arabic copy)"),
      },
      annotations: { destructiveHint: true },
    },
    async ({ heroId, version, status, force }) => {
      try {
        const { hero, error } = await resolveTargetHero(heroId, version);
        if (error || !hero) return errorContent(error || "Volume not found.");

        if (status === "published" && !force) {
          const blockers: string[] = [];
          const placedIds = Object.keys(hero.beacons || {});
          if (placedIds.length === 0) {
            blockers.push(
              `Vol. ${hero.version} has 0 beacons placed on the mural. Run auto_locate_beacons or update_volume_beacons first (or pass force=true).`
            );
          } else {
            const data = await getAdminClippingsData();
            const byId = new Map(data.stories.map((s) => [s.id, s]));
            const missingAr = placedIds
              .map((id) => byId.get(id))
              .filter((s): s is CommitStory => s !== undefined && !isArReady(s))
              .map((s) => ({ id: s.id, title: s.title }));
            if (missingAr.length > 0) {
              blockers.push(
                `${missingAr.length} placed clipping(s) are missing Arabic title_ar/explanation_ar: ${missingAr.map((m) => m.title).join(", ")}.`
              );
            }
          }

          if (blockers.length > 0) {
            return errorContent("Pre-flight publish check failed.", {
              volumeVersion: hero.version,
              blockers,
              hint: "Fix the blockers above or re-run set_volume_status with force=true.",
            });
          }
        }

        const updated = await updateHeroVolumeMeta(hero.id, { status: status as HeroStatus });
        revalidateClippingsPages();

        return jsonContent({
          ok: true,
          hero: updated,
        });
      } catch (err) {
        return errorContent(err instanceof Error ? err.message : "Failed to update volume status");
      }
    }
  );

  // 11. Atomic Repo Sources Policy Management
  server.registerTool(
    "manage_repo_sources",
    {
      description:
        "Inspect or atomically update the GitHub repository fetch policy for Clippings without wiping existing rules or flags.",
      inputSchema: {
        action: z.enum([
          "get",
          "include_repo",
          "exclude_repo",
          "reset_repo",
          "add_pattern_rule",
          "remove_pattern_rule",
          "set_policy_flags",
        ]),
        repo: z.string().optional().describe("Repo name or owner/name (for include_repo, exclude_repo, reset_repo)"),
        pattern: z.string().max(80).optional().describe("Glob pattern e.g. 'demo-*' (for add_pattern_rule, remove_pattern_rule)"),
        patternAction: z.enum(["include", "exclude"]).optional().default("exclude"),
        mode: z.enum(["exclude_selected", "include_only"]).optional(),
        include_private: z.boolean().optional(),
        include_forks: z.boolean().optional(),
        include_archived: z.boolean().optional(),
      },
      annotations: { idempotentHint: true },
    },
    async ({
      action,
      repo,
      pattern,
      patternAction,
      mode,
      include_private,
      include_forks,
      include_archived,
    }) => {
      try {
        const current = await getRepoFetchPolicy();

        if (action === "get") {
          const stats = await getRepoActivityStats();
          return jsonContent({ policy: current, activityStats: stats });
        }

        const next = sanitizeRepoFetchPolicy({ ...current });

        if (action === "include_repo" || action === "exclude_repo" || action === "reset_repo") {
          const key = repo ? normalizeRepoKey(repo) : "";
          if (!key) return errorContent(`"repo" is required for action "${action}".`);
          next.included_repos = next.included_repos.filter((r) => r !== key);
          next.excluded_repos = next.excluded_repos.filter((r) => r !== key);
          if (action === "include_repo") next.included_repos.push(key);
          if (action === "exclude_repo") next.excluded_repos.push(key);
        } else if (action === "add_pattern_rule") {
          const cleanPat = pattern?.trim() || "";
          if (!cleanPat) return errorContent('"pattern" is required for add_pattern_rule.');
          next.pattern_rules.push({
            id: `rule-${Date.now()}`,
            pattern: cleanPat,
            action: patternAction,
          });
        } else if (action === "remove_pattern_rule") {
          const cleanPat = pattern?.trim().toLowerCase() || "";
          if (!cleanPat) return errorContent('"pattern" is required for remove_pattern_rule.');
          next.pattern_rules = next.pattern_rules.filter(
            (r) => r.pattern.toLowerCase() !== cleanPat
          );
        } else if (action === "set_policy_flags") {
          if (mode !== undefined) next.mode = mode;
          if (include_private !== undefined) next.include_private = include_private;
          if (include_forks !== undefined) next.include_forks = include_forks;
          if (include_archived !== undefined) next.include_archived = include_archived;
        }

        const saved = await saveRepoFetchPolicy(next);
        return jsonContent({ ok: true, action, policy: saved });
      } catch (err) {
        return errorContent(err instanceof Error ? err.message : "Failed to manage repo sources");
      }
    }
  );

  // 12. Site Analytics & Visitor Stats
  server.registerTool(
    "get_site_stats",
    {
      description:
        "Inspect SalehSpace visitor analytics, top pages, top clicks, referrers, geo, and devices for the last N days (7..180).",
      inputSchema: {
        days: z.number().int().min(7).max(180).optional().default(30),
        includeRecent: z.boolean().optional().default(false),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ days, includeRecent }) => {
      try {
        const stats = await getAdminStats(days);
        const { recent, ...summary } = stats;
        return jsonContent({
          ...summary,
          ...(includeRecent ? { recent: recent.slice(0, 30) } : { recentCount: recent.length }),
        });
      } catch (err) {
        return errorContent(err instanceof Error ? err.message : "Failed to load site stats");
      }
    }
  );

  // 13. Delete Volume (Transactional FK Cleanup + Optional Version Compaction)
  server.registerTool(
    "delete_volume",
    {
      description:
        "Permanently delete a Living Mural Volume by heroId or numeric version, detach its commit_stories.volume_id references cleanly, and optionally compact remaining version numbers to 1..N (and sync 'Vol. N' labels).",
      inputSchema: {
        heroId: z.string().optional().describe("Volume UUID to delete"),
        version: z
          .number()
          .int()
          .positive()
          .optional()
          .describe("Numeric volume version to delete (e.g. 1 for v1)"),
        compactVersions: z
          .boolean()
          .optional()
          .default(true)
          .describe("Compact remaining volume versions to 1..N after deletion"),
        syncLabels: z
          .boolean()
          .optional()
          .default(true)
          .describe("When compactVersions=true, also sync volume_label to 'Vol. <n>'"),
      },
      annotations: { destructiveHint: true },
    },
    async ({ heroId, version, compactVersions, syncLabels }) => {
      if (heroId === undefined && version === undefined) {
        return errorContent(
          "Specify either heroId or version explicitly to delete a volume."
        );
      }
      try {
        const { hero, error } = await resolveTargetHero(heroId, version);
        if (error || !hero) return errorContent(error || "Volume not found.");

        const result = await deleteHeroVolume(hero.id, {
          compactVersions,
          syncLabels,
        });
        if (!result.deleted) {
          return errorContent(`Volume v${hero.version} was not found.`);
        }
        revalidateClippingsPages();

        return jsonContent({
          ok: true,
          deleted: {
            id: result.deleted.id,
            version: result.deleted.version,
            volume_label: result.deleted.volume_label,
            status: result.deleted.status,
          },
          remainingVolumes: result.remainingVolumes.map((v) => ({
            id: v.id,
            version: v.version,
            volume_label: v.volume_label,
            status: v.status,
            beaconCount: Object.keys(v.beacons).length,
          })),
        });
      } catch (err) {
        return errorContent(err instanceof Error ? err.message : "Failed to delete volume");
      }
    }
  );

  // 14. Renumber Volumes (Two-Pass 1..N Compaction)
  server.registerTool(
    "renumber_volumes",
    {
      description:
        "Compact all Living Mural Volume version numbers sequentially to 1..N in ascending chronological/version order, optionally syncing each volume_label to 'Vol. <n>'.",
      inputSchema: {
        syncLabels: z
          .boolean()
          .optional()
          .default(false)
          .describe("If true, also set each volume's volume_label to 'Vol. <n>'"),
      },
      annotations: { idempotentHint: true },
    },
    async ({ syncLabels }) => {
      try {
        const volumes = await renumberHeroVolumes({ syncLabels });
        revalidateClippingsPages();
        return jsonContent({
          ok: true,
          totalVolumes: volumes.length,
          volumes: volumes.map((v) => ({
            id: v.id,
            version: v.version,
            volume_label: v.volume_label,
            status: v.status,
            beaconCount: Object.keys(v.beacons).length,
          })),
        });
      } catch (err) {
        return errorContent(err instanceof Error ? err.message : "Failed to renumber volumes");
      }
    }
  );

  // 15. Replace Volume Mural Image In-Place
  server.registerTool(
    "replace_volume_image",
    {
      description:
        "Replace the panoramic mural artwork of an existing Volume in place from an HTTPS imageUrl or small imageBase64 (<= 3.2 MB raw), preserving its version/status/metadata and optionally re-running Vision beacon auto-detection.",
      inputSchema: {
        heroId: z.string().optional(),
        version: z.number().int().positive().optional(),
        imageUrl: z.string().url().optional().describe("Public HTTPS URL of the new mural image"),
        imageBase64: z
          .string()
          .optional()
          .describe("Raw base64 image bytes (max ~3.2 MB raw)"),
        reLocateBeacons: z
          .boolean()
          .optional()
          .default(false)
          .describe("If true, re-run Vision auto-locate on the volume's stories after replacing the image"),
        preserveManual: z.boolean().optional().default(true),
        allowFallback: z.boolean().optional().default(false),
      },
      annotations: { openWorldHint: true },
    },
    async ({
      heroId,
      version,
      imageUrl,
      imageBase64,
      reLocateBeacons,
      preserveManual,
      allowFallback,
    }) => {
      try {
        const { hero, error } = await resolveTargetHero(heroId, version);
        if (error || !hero) return errorContent(error || "Volume not found.");

        const loaded = await loadAndValidateMuralImage({ imageUrl, imageBase64 });
        if (!loaded.ok) return errorContent(loaded.error);

        const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
        const key = `heroes/volume-v${hero.version}-${stamp}.${loaded.ext}`;
        const stored = await storeStoryImage(key, loaded.bytes, loaded.mimeType);

        let updated = await replaceHeroVolumeImage(hero.id, stored.url);
        if (!updated) return errorContent(`Volume v${hero.version} not found.`);

        let locatorProvider = "skipped";
        let fallbackSkipped = false;
        if (reLocateBeacons) {
          const data = await getAdminClippingsData();
          const existingIds = new Set(Object.keys(hero.beacons || {}));
          const targetStories =
            existingIds.size > 0
              ? data.stories.filter((s) => existingIds.has(s.id))
              : data.stories.filter((s) => s.volume_id === hero.id);

          if (targetStories.length > 0) {
            const located = await locateBeaconsWithVision(
              { data: loaded.bytes.toString("base64"), mimeType: loaded.mimeType },
              targetStories
            );
            locatorProvider = located.provider;
            if (located.provider === "fallback-spread" && !allowFallback) {
              fallbackSkipped = true;
            } else {
              const merged: BeaconMap = { ...hero.beacons, ...located.beacons };
              if (preserveManual && hero.beacons) {
                for (const [id, pin] of Object.entries(hero.beacons)) {
                  if (pin.source === "manual") merged[id] = pin;
                }
              }
              const repelled = resolveBeaconCollisions(merged);
              updated = (await updateHeroVolumeMeta(hero.id, { beacons: repelled })) ?? updated;
            }
          }
        }

        revalidateClippingsPages();
        return jsonContent({
          ok: true,
          storage: stored.backend,
          locatorProvider,
          fallbackSkipped,
          beaconCount: Object.keys(updated.beacons).length,
          hero: updated,
        });
      } catch (err) {
        return errorContent(err instanceof Error ? err.message : "Failed to replace volume image");
      }
    }
  );

  // 16. Retroactively Purge Clippings From Excluded Repos
  server.registerTool(
    "purge_excluded_clippings",
    {
      description:
        "Evaluate all stored clippings against the active Repo Sources policy (clippings_repo_policy) and delete any clippings from excluded/disallowed repos (also stripping their beacons). Defaults to dryRun=true for safety.",
      inputSchema: {
        dryRun: z
          .boolean()
          .optional()
          .default(true)
          .describe("Preview matching excluded clippings without deleting them (pass dryRun=false to delete)"),
      },
      annotations: { destructiveHint: true },
    },
    async ({ dryRun }) => {
      try {
        const [policy, data] = await Promise.all([
          getRepoFetchPolicy(),
          getAdminClippingsData(),
        ]);

        const matches = data.stories
          .map((story) => {
            const evalResult = evaluateRepoPolicy(
              { name: story.repo_name, is_private: story.is_private },
              policy
            );
            return { story, evalResult };
          })
          .filter(({ evalResult }) => !evalResult.included);

        if (dryRun || matches.length === 0) {
          return jsonContent({
            dryRun,
            matchedCount: matches.length,
            deletedCount: 0,
            matches: matches.map(({ story, evalResult }) => ({
              id: story.id,
              repo_name: story.repo_name,
              title: story.title,
              reason: evalResult.reason,
              ...(evalResult.matchedPattern ? { matchedPattern: evalResult.matchedPattern } : {}),
            })),
          });
        }

        const deleted: Array<{ id: string; repo_name: string; title: string; reason: string }> = [];
        for (const { story, evalResult } of matches) {
          const ok = await deleteCommitStory(story.id);
          if (ok) {
            deleted.push({
              id: story.id,
              repo_name: story.repo_name,
              title: story.title,
              reason: evalResult.reason,
            });
          }
        }

        if (deleted.length > 0) revalidateClippingsPages();

        return jsonContent({
          dryRun: false,
          matchedCount: matches.length,
          deletedCount: deleted.length,
          deleted,
        });
      } catch (err) {
        return errorContent(err instanceof Error ? err.message : "Failed to purge excluded clippings");
      }
    }
  );

  // 17. Skip or Restore Clippings for Future Volumes
  server.registerTool(
    "set_clipping_skipped",
    {
      description:
        "Mark one or more clippings as skipped (is_skipped=true) so low-signal commits stay excluded from future volumes and public views without disabling the repository or deleting the record (pass skipped=false to restore).",
      inputSchema: {
        storyId: z.string().optional().describe("Single clipping UUID"),
        storyIds: z.array(z.string()).max(30).optional().describe("Batch of clipping UUIDs"),
        skipped: z.boolean().optional().default(true),
      },
      annotations: { idempotentHint: true },
    },
    async ({ storyId, storyIds, skipped }) => {
      const ids = storyIds?.length ? storyIds : storyId ? [storyId] : [];
      if (ids.length === 0) {
        return errorContent("Provide storyId or storyIds.");
      }
      const invalid = ids.filter((id) => !isValidUuid(id));
      if (invalid.length > 0) {
        return errorContent("One or more storyIds are not valid UUIDs.", { invalid });
      }
      try {
        const updated: Array<{ id: string; title: string; repo_name: string; is_skipped: boolean }> = [];
        const notFound: string[] = [];
        for (const id of ids) {
          const saved = await updateCommitStoryContent(id.trim(), { is_skipped: skipped });
          if (saved) {
            updated.push({
              id: saved.id,
              title: saved.title,
              repo_name: saved.repo_name,
              is_skipped: saved.is_skipped,
            });
          } else {
            notFound.push(id);
          }
        }
        if (updated.length > 0) revalidateClippingsPages();
        return jsonContent({ ok: true, skipped, updatedCount: updated.length, updated, notFound });
      } catch (err) {
        return errorContent(err instanceof Error ? err.message : "Failed to update skipped status");
      }
    }
  );

  // 18. One-Tap Automated Next Volume Builder (3-Candidate Art Direction + Vision Critique + Draft Upload)
  server.registerTool(
    "build_next_volume",
    {
      description:
        "Run the complete Official Living Mural Volume Creation Workflow server-side in one call: pulls unassigned non-skipped clippings, normalizes missing Arabic copy, generates 3 distinct 4:3 ligne-claire mural candidates in parallel, critiques them with Vision to pick the cleanest zero-text winner, uploads only the winner to R2 as a draft, and Vision-locates all beacons.",
      inputSchema: {
        volumeLabel: z.string().max(80).optional().describe("Optional display label, defaults to 'Vol. <N>'"),
        customVibe: z.string().max(400).optional().describe("Optional world setting override for Candidate A"),
        storyIds: z.array(z.string()).optional().describe("Optional explicit clipping UUIDs (defaults to all unassigned non-skipped clippings)"),
        maxStories: z.number().int().min(1).max(16).optional().default(12),
        candidateCount: z.number().int().min(1).max(3).optional().default(3),
        normalizeMissingAr: z.boolean().optional().default(true),
        status: z.enum(["draft", "published", "archived"]).optional().default("draft"),
        allowFallback: z.boolean().optional().default(false),
      },
      annotations: { openWorldHint: true },
    },
    async ({
      volumeLabel,
      customVibe,
      storyIds,
      maxStories,
      candidateCount,
      normalizeMissingAr,
      status,
      allowFallback,
    }) => {
      if (storyIds && storyIds.length > 0) {
        const invalid = storyIds.filter((id) => !isValidUuid(id));
        if (invalid.length > 0) {
          return errorContent("One or more storyIds are not valid UUIDs.", { invalid });
        }
      }
      try {
        const result = await buildNextVolumeAutomated({
          volumeLabel,
          customVibe,
          storyIds,
          maxStories,
          candidateCount,
          normalizeMissingAr,
          status,
          allowFallback,
        });
        if (result.hero.status === "published") revalidateClippingsPages();
        return jsonContent(result);
      } catch (err) {
        return errorContent(
          err instanceof Error ? err.message : "Automated volume build failed"
        );
      }
    }
  );

  // 19. Manage Volume Mural Candidates (List / Add / Select)
  server.registerTool(
    "manage_volume_candidates",
    {
      description:
        "List, attach (via HTTPS imageUrl or <= 3.2 MB imageBase64), or select among multiple mural candidates stored on a Living Mural Volume so the user can inspect and switch between all generated options in Clippings Studio.",
      inputSchema: {
        action: z.enum(["list", "add", "select"]),
        heroId: z.string().optional(),
        version: z.number().int().positive().optional(),
        candidateId: z.string().max(40).optional().describe("Candidate ID e.g. 'A', 'B', 'C'"),
        label: z.string().max(60).optional().describe("Display label e.g. 'Candidate B'"),
        concept_name: z.string().max(120).optional().describe("Short concept title"),
        imageUrl: z.string().url().optional(),
        imageBase64: z.string().optional(),
        world_prompt: z.string().max(4000).optional(),
        is_recommended: z.boolean().optional(),
        score: z.number().min(0).max(100).optional(),
        verdict: z.string().max(400).optional(),
        beacons: z
          .record(
            z.string(),
            z.object({
              x: z.number().min(0).max(1),
              y: z.number().min(0).max(1),
              zoom: z.number().min(1.3).max(3.0).optional().default(2.0),
              source: z.enum(["manual", "vision"]).optional().default("manual"),
            })
          )
          .optional(),
        autoLocate: z.boolean().optional().default(true),
      },
      annotations: { openWorldHint: true },
    },
    async ({
      action,
      heroId,
      version,
      candidateId,
      label,
      concept_name,
      imageUrl,
      imageBase64,
      world_prompt,
      is_recommended,
      score,
      verdict,
      beacons,
      autoLocate,
    }) => {
      try {
        const { hero, error } = await resolveTargetHero(heroId, version);
        if (error || !hero) return errorContent(error || "Volume not found.");

        if (action === "list") {
          return jsonContent({
            heroId: hero.id,
            version: hero.version,
            activeImageUrl: hero.image_url,
            candidates: hero.world_state_ledger.candidates || [],
          });
        }

        if (action === "add") {
          const id = candidateId?.trim() || `C${(hero.world_state_ledger.candidates?.length || 0) + 1}`;
          let finalUrl = imageUrl;
          if (imageBase64 || (imageUrl && !imageUrl.includes(getR2Config()?.publicUrl || "__none__"))) {
            const loaded = await loadAndValidateMuralImage({ imageUrl, imageBase64 });
            if (!loaded.ok) return errorContent(loaded.error);
            const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
            const key = `heroes/volume-v${hero.version}-${id.toLowerCase()}-${stamp}.${loaded.ext}`;
            const stored = await storeStoryImage(key, loaded.bytes, loaded.mimeType);
            finalUrl = stored.url;
          }
          if (!finalUrl) {
            return errorContent("Provide imageUrl or imageBase64 when action='add'.");
          }
          const entry: MuralCandidate = {
            id,
            label: label?.trim() || `Candidate ${id}`,
            concept_name: concept_name?.trim() || `Concept ${id}`,
            image_url: finalUrl,
            ...(world_prompt ? { world_prompt } : {}),
            ...(is_recommended !== undefined ? { is_recommended } : {}),
            ...(score !== undefined ? { score } : {}),
            ...(verdict ? { verdict } : {}),
            ...(beacons ? { beacons: sanitizeBeaconMap(beacons) } : {}),
          };
          const updated = await upsertHeroVolumeCandidates(hero.id, [entry]);
          return jsonContent({
            ok: true,
            candidate: entry,
            candidateCount: updated?.world_state_ledger.candidates?.length ?? 0,
            hero: updated,
          });
        }

        if (!candidateId?.trim()) {
          return errorContent("candidateId is required when action='select'.");
        }
        const existingCands = hero.world_state_ledger.candidates || [];
        const target = existingCands.find(
          (c) => c.id === candidateId.trim() || c.label.toLowerCase() === candidateId.trim().toLowerCase()
        );
        if (!target) return errorContent(`Candidate "${candidateId}" not found on Vol. ${hero.version}.`);

        let overrideBeacons: BeaconMap | undefined;
        let locatorProvider = target.beacons && Object.keys(target.beacons).length > 0 ? "saved" : "kept";
        if ((!target.beacons || Object.keys(target.beacons).length === 0) && autoLocate) {
          const data = await getAdminClippingsData();
          const mappedIds = new Set(Object.keys(hero.beacons || {}));
          const targetStories = mappedIds.size > 0
            ? data.stories.filter((s) => mappedIds.has(s.id))
            : data.stories.filter((s) => s.volume_id === hero.id);
          if (targetStories.length > 0) {
            const located = await locateBeaconsWithVision(target.image_url, targetStories);
            if (located.provider !== "fallback-spread") {
              overrideBeacons = located.beacons;
              locatorProvider = located.provider;
            }
          }
        }

        const selected = await selectHeroVolumeCandidate(hero.id, target.id, overrideBeacons);
        if (!selected) return errorContent("Failed to select candidate.");
        if (selected.hero.status === "published") revalidateClippingsPages();
        return jsonContent({
          ok: true,
          locatorProvider,
          candidate: selected.candidate,
          hero: selected.hero,
        });
      } catch (err) {
        return errorContent(err instanceof Error ? err.message : "Failed to manage volume candidates");
      }
    }
  );

  return server;
}

async function handleMcpRequest(request: Request): Promise<Response> {
  const auth = verifyMcpRequest(request);
  if (!auth.authorized) {
    return NextResponse.json(
      { error: auth.error || "Unauthorized" },
      { status: auth.status || 401 }
    );
  }

  const server = createSalehSpaceAdminMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  await server.connect(transport);
  try {
    return await transport.handleRequest(request);
  } finally {
    await server.close();
  }
}

export async function POST(request: Request) {
  return handleMcpRequest(request);
}

export async function GET(request: Request) {
  return handleMcpRequest(request);
}

export async function DELETE(request: Request) {
  return handleMcpRequest(request);
}
