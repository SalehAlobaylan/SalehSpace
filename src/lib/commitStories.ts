import "server-only";

import { DatabaseNotConfiguredError, getDbOrNull } from "./db";
import { sanitizeSceneSpec, type CommitSceneSpec } from "./commitSceneTypes";
import type {
  CommitStory,
  DiffStats,
  HeroSnapshot,
  IngestPayload,
  StoriesPayload,
  StoryCategory,
  StoryRenderMode,
  WorldStateLedger,
} from "./commitStoryTypes";

const VALID_CATEGORIES = new Set<StoryCategory>([
  "architecture",
  "feature",
  "security",
  "performance",
  "ui",
  "infra",
  "ai",
]);

function normalizeCategory(raw: string): StoryCategory {
  return VALID_CATEGORIES.has(raw as StoryCategory)
    ? (raw as StoryCategory)
    : "feature";
}

function normalizeRenderMode(raw: string | null | undefined): StoryRenderMode {
  if (raw === "image" || raw === "hybrid" || raw === "3d") return raw;
  return "3d";
}

function parseJsonField<T>(val: unknown, fallback: T): T {
  if (val && typeof val === "object") return val as T;
  if (typeof val === "string") {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

const EMPTY_PAYLOAD: StoriesPayload = {
  hero: null,
  heroes: [],
  stories: [],
  totalStories: 0,
};

function isMissingSchemaError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = (error as { code?: string }).code;
  // 42P01 = undefined_table, 42703 = undefined_column
  return code === "42P01" || code === "42703";
}

export async function getPublicStoriesPayload(
  storyLimit = 24,
  heroLimit = 12
): Promise<StoriesPayload> {
  const db = getDbOrNull();
  if (!db) return EMPTY_PAYLOAD;

  try {
    const [storyRows, heroRows, countRows] = await Promise.all([
      db<
        Array<{
          id: string;
          session_key: string;
          repo_name: string;
          is_private: boolean;
          commit_shas: string[];
          commit_url: string | null;
          title: string;
          explanation: string;
          category: string;
          significance: number;
          diff_stats: unknown;
          image_url: string | null;
          scene_spec: unknown;
          render_mode: string | null;
          hero_landmark: string | null;
          committed_at: string;
          created_at: string;
        }>
      >`
        SELECT
          id::text,
          session_key,
          repo_name,
          is_private,
          commit_shas,
          CASE WHEN is_private THEN NULL ELSE commit_url END AS commit_url,
          title,
          explanation,
          category,
          significance::int,
          diff_stats,
          image_url,
          scene_spec,
          render_mode,
          hero_landmark,
          committed_at::text,
          created_at::text
        FROM commit_stories
        ORDER BY committed_at DESC
        LIMIT ${Math.max(1, Math.min(storyLimit, 60))}
      `,
      db<
        Array<{
          id: string;
          version: number;
          frame_type: string;
          image_url: string;
          world_state_ledger: unknown;
          story_count: number;
          latest_story_id: string | null;
          created_at: string;
        }>
      >`
        SELECT
          id::text,
          version::int,
          frame_type,
          image_url,
          world_state_ledger,
          story_count::int,
          latest_story_id::text,
          created_at::text
        FROM hero_snapshots
        ORDER BY version DESC
        LIMIT ${Math.max(1, Math.min(heroLimit, 30))}
      `,
      db<Array<{ count: number }>>`
        SELECT COUNT(*)::int AS count FROM commit_stories
      `,
    ]);

    const stories: CommitStory[] = storyRows.map((row) => {
      const category = normalizeCategory(row.category);
      const parsedSpec = parseJsonField<CommitSceneSpec | null>(row.scene_spec, null);
      return {
        ...row,
        commit_shas: row.is_private ? [] : row.commit_shas || [],
        category,
        render_mode: normalizeRenderMode(row.render_mode),
        scene_spec: parsedSpec
          ? sanitizeSceneSpec(parsedSpec, {
              repoName: row.repo_name,
              title: row.title,
              category,
            })
          : null,
        diff_stats: parseJsonField<DiffStats>(row.diff_stats, {
          files: 0,
          additions: 0,
          deletions: 0,
        }),
      };
    });

    const heroes: HeroSnapshot[] = heroRows.map((row) => ({
      ...row,
      frame_type: row.frame_type === "delta" ? "delta" : "keyframe",
      world_state_ledger: parseJsonField<WorldStateLedger>(
        row.world_state_ledger,
        {
          theme: "SalehSpace Engineering Universe",
          zones: [],
          landmarks: [],
          summary: "",
        }
      ),
    }));

    return {
      hero: heroes[0] ?? null,
      heroes,
      stories,
      totalStories: countRows[0]?.count ?? stories.length,
    };
  } catch (error) {
    if (isMissingSchemaError(error)) {
      return EMPTY_PAYLOAD;
    }
    console.error("getPublicStoriesPayload failed:", error);
    return EMPTY_PAYLOAD;
  }
}

export interface SyncContext {
  lastSyncedAt: string | null;
  knownShas: string[];
  totalStories: number;
  latestHero: HeroSnapshot | null;
  styleAnchorUrl: string | null;
}

export async function getStorySyncContext(): Promise<SyncContext> {
  const db = getDbOrNull();
  if (!db) {
    throw new DatabaseNotConfiguredError();
  }

  const [stateRows, shaRows, countRows, heroRows, firstStoryRows] =
    await Promise.all([
      db<Array<{ last_synced_at: string }>>`
        SELECT last_synced_at::text FROM story_sync_state WHERE key = 'github_account' LIMIT 1
      `,
      db<Array<{ sha: string }>>`
        SELECT sha FROM raw_commits ORDER BY committed_at DESC LIMIT 2000
      `,
      db<Array<{ count: number }>>`
        SELECT COUNT(*)::int AS count FROM commit_stories
      `,
      db<
        Array<{
          id: string;
          version: number;
          frame_type: string;
          image_url: string;
          world_state_ledger: unknown;
          story_count: number;
          latest_story_id: string | null;
          created_at: string;
        }>
      >`
        SELECT
          id::text,
          version::int,
          frame_type,
          image_url,
          world_state_ledger,
          story_count::int,
          latest_story_id::text,
          created_at::text
        FROM hero_snapshots
        ORDER BY version DESC
        LIMIT 1
      `,
      db<Array<{ image_url: string | null }>>`
        SELECT image_url FROM commit_stories WHERE image_url IS NOT NULL ORDER BY committed_at ASC LIMIT 1
      `,
    ]);

  const latestHeroRow = heroRows[0];
  const latestHero: HeroSnapshot | null = latestHeroRow
    ? {
        ...latestHeroRow,
        frame_type: latestHeroRow.frame_type === "delta" ? "delta" : "keyframe",
        world_state_ledger: parseJsonField<WorldStateLedger>(
          latestHeroRow.world_state_ledger,
          {
            theme: "SalehSpace Engineering Universe",
            zones: [],
            landmarks: [],
            summary: "",
          }
        ),
      }
    : null;

  return {
    lastSyncedAt: stateRows[0]?.last_synced_at ?? null,
    knownShas: shaRows.map((r) => r.sha),
    totalStories: countRows[0]?.count ?? 0,
    latestHero,
    styleAnchorUrl: firstStoryRows[0]?.image_url ?? null,
  };
}

export async function ingestCommitStories(payload: IngestPayload): Promise<{
  storiesUpserted: number;
  rawCommitsUpserted: number;
  heroVersion: number | null;
}> {
  const db = getDbOrNull();
  if (!db) {
    throw new DatabaseNotConfiguredError();
  }

  let storiesUpserted = 0;
  let rawCommitsUpserted = 0;
  let heroVersion: number | null = null;
  const sessionKeyToId = new Map<string, string>();

  await db.begin(async (tx) => {
    const sql = tx as unknown as typeof db;

    if (Array.isArray(payload.stories)) {
      for (const story of payload.stories) {
        const category = normalizeCategory(story.category);
        const significance = Math.max(1, Math.min(5, Math.round(story.significance || 3)));
        const commitUrl = story.is_private ? null : story.commit_url ?? null;
        const renderMode = normalizeRenderMode(story.render_mode);
        const sanitizedSpec = story.scene_spec
          ? sanitizeSceneSpec(story.scene_spec, {
              repoName: story.repo_name,
              title: story.title,
              category,
            })
          : null;

        const [row] = await sql<Array<{ id: string }>>`
          INSERT INTO commit_stories (
            session_key, repo_name, is_private, commit_shas, commit_url,
            title, explanation, category, significance, diff_stats,
            image_url, visual_prompt, scene_spec, render_mode, hero_landmark, committed_at
          ) VALUES (
            ${story.session_key},
            ${story.repo_name},
            ${story.is_private},
            ${story.commit_shas},
            ${commitUrl},
            ${story.title},
            ${story.explanation},
            ${category},
            ${significance},
            ${JSON.stringify(story.diff_stats || {})}::jsonb,
            ${story.image_url ?? null},
            ${story.visual_prompt},
            ${sanitizedSpec ? JSON.stringify(sanitizedSpec) : null}::jsonb,
            ${renderMode},
            ${story.hero_landmark ?? null},
            ${story.committed_at}::timestamptz
          )
          ON CONFLICT (session_key) DO UPDATE SET
            title = EXCLUDED.title,
            explanation = EXCLUDED.explanation,
            category = EXCLUDED.category,
            significance = EXCLUDED.significance,
            diff_stats = EXCLUDED.diff_stats,
            image_url = COALESCE(EXCLUDED.image_url, commit_stories.image_url),
            visual_prompt = EXCLUDED.visual_prompt,
            scene_spec = COALESCE(EXCLUDED.scene_spec, commit_stories.scene_spec),
            render_mode = EXCLUDED.render_mode,
            hero_landmark = EXCLUDED.hero_landmark
          RETURNING id::text
        `;

        if (row?.id) {
          sessionKeyToId.set(story.session_key, row.id);
          storiesUpserted += 1;
        }
      }
    }

    if (Array.isArray(payload.raw_commits)) {
      for (const raw of payload.raw_commits) {
        const storyId = raw.story_session_key
          ? sessionKeyToId.get(raw.story_session_key) ?? null
          : null;

        await sql`
          INSERT INTO raw_commits (
            sha, repo_full_name, is_private, branch, message,
            files_changed, additions, deletions, committed_at, status, story_id
          ) VALUES (
            ${raw.sha},
            ${raw.repo_full_name},
            ${raw.is_private},
            ${raw.branch ?? null},
            ${raw.message ? raw.message.slice(0, 500) : null},
            ${raw.files_changed ?? 0},
            ${raw.additions ?? 0},
            ${raw.deletions ?? 0},
            ${raw.committed_at}::timestamptz,
            ${raw.status},
            ${storyId}::uuid
          )
          ON CONFLICT (sha) DO UPDATE SET
            status = EXCLUDED.status,
            story_id = COALESCE(EXCLUDED.story_id, raw_commits.story_id)
        `;
        rawCommitsUpserted += 1;
      }
    }

    if (payload.hero) {
      const latestStoryId = payload.hero.latest_story_session_key
        ? sessionKeyToId.get(payload.hero.latest_story_session_key) ?? null
        : null;

      await sql`
        INSERT INTO hero_snapshots (
          version, frame_type, image_url, world_state_ledger, story_count, latest_story_id
        ) VALUES (
          ${payload.hero.version},
          ${payload.hero.frame_type === "delta" ? "delta" : "keyframe"},
          ${payload.hero.image_url},
          ${JSON.stringify(payload.hero.world_state_ledger || {})}::jsonb,
          ${payload.hero.story_count},
          ${latestStoryId}::uuid
        )
        ON CONFLICT (version) DO UPDATE SET
          frame_type = EXCLUDED.frame_type,
          image_url = EXCLUDED.image_url,
          world_state_ledger = EXCLUDED.world_state_ledger,
          story_count = EXCLUDED.story_count,
          latest_story_id = COALESCE(EXCLUDED.latest_story_id, hero_snapshots.latest_story_id)
      `;
      heroVersion = payload.hero.version;
    }

    if (payload.last_synced_at) {
      await sql`
        INSERT INTO story_sync_state (key, last_synced_at, updated_at)
        VALUES ('github_account', ${payload.last_synced_at}::timestamptz, NOW())
        ON CONFLICT (key) DO UPDATE SET
          last_synced_at = GREATEST(story_sync_state.last_synced_at, EXCLUDED.last_synced_at),
          updated_at = NOW()
      `;
    }
  });

  return { storiesUpserted, rawCommitsUpserted, heroVersion };
}
