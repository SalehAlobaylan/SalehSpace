import "server-only";

import { DatabaseNotConfiguredError, getDbOrNull } from "./db";
import { sanitizeSceneSpec, type CommitSceneSpec } from "./commitSceneTypes";
import {
  DEFAULT_REPO_POLICY,
  sanitizeRepoFetchPolicy,
  type RepoFetchPolicy,
} from "./repoSources";
import type {
  BeaconMap,
  CommitStory,
  DiffStats,
  HeroSnapshot,
  HeroStatus,
  IngestPayload,
  MuralBeacon,
  MuralCandidate,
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
  return "image";
}

function normalizeHeroStatus(raw: string | null | undefined): HeroStatus {
  if (raw === "draft" || raw === "archived" || raw === "published") return raw;
  return "published";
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

function parseStringArray(val: unknown): string[] {
  const parsed = parseJsonField<unknown>(val, []);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean)
    .slice(0, 4);
}

export function sanitizeBeaconMap(raw: unknown): BeaconMap {
  const parsed = parseJsonField<Record<string, unknown>>(raw, {});
  const out: BeaconMap = {};
  for (const [id, entry] of Object.entries(parsed)) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Partial<MuralBeacon>;
    const x = Number(obj.x);
    const y = Number(obj.y);
    const zoom = Number(obj.zoom);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    out[id] = {
      x: Math.max(0.04, Math.min(0.96, Number(x.toFixed(4)))),
      y: Math.max(0.04, Math.min(0.96, Number(y.toFixed(4)))),
      zoom: Number.isFinite(zoom)
        ? Math.max(1.3, Math.min(3.0, Number(zoom.toFixed(2))))
        : 2.0,
      source: obj.source === "manual" ? "manual" : "vision",
    };
  }
  return out;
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

interface RawStoryRow {
  id: string;
  session_key: string;
  repo_name: string;
  is_private: boolean;
  commit_shas: string[];
  commit_url: string | null;
  project_name?: string | null;
  project_name_ar?: string | null;
  project_tagline?: string | null;
  project_tagline_ar?: string | null;
  title: string;
  explanation: string;
  title_ar?: string | null;
  explanation_ar?: string | null;
  highlights?: unknown;
  highlights_ar?: unknown;
  category: string;
  significance: number;
  diff_stats: unknown;
  image_url: string | null;
  scene_spec: unknown;
  render_mode: string | null;
  hero_landmark: string | null;
  volume_id?: string | null;
  is_skipped?: boolean | null;
  committed_at: string;
  created_at: string;
}

interface RawHeroRow {
  id: string;
  version: number;
  frame_type: string;
  image_url: string;
  world_state_ledger: unknown;
  beacons?: unknown;
  volume_label?: string | null;
  status?: string | null;
  world_prompt?: string | null;
  story_count: number;
  latest_story_id: string | null;
  created_at: string;
}

function mapStoryRow(row: RawStoryRow): CommitStory {
  const category = normalizeCategory(row.category);
  const parsedSpec = parseJsonField<CommitSceneSpec | null>(row.scene_spec, null);
  return {
    id: row.id,
    session_key: row.session_key,
    repo_name: row.repo_name,
    is_private: row.is_private,
    commit_shas: row.is_private ? [] : row.commit_shas || [],
    commit_url: row.is_private ? null : row.commit_url,
    project_name: row.project_name ?? null,
    project_name_ar: row.project_name_ar ?? null,
    project_tagline: row.project_tagline ?? null,
    project_tagline_ar: row.project_tagline_ar ?? null,
    title: row.title,
    explanation: row.explanation,
    title_ar: row.title_ar ?? null,
    explanation_ar: row.explanation_ar ?? null,
    highlights: parseStringArray(row.highlights),
    highlights_ar: parseStringArray(row.highlights_ar),
    category,
    significance: row.significance,
    diff_stats: parseJsonField<DiffStats>(row.diff_stats, {
      files: 0,
      additions: 0,
      deletions: 0,
    }),
    image_url: row.image_url,
    scene_spec: parsedSpec
      ? sanitizeSceneSpec(parsedSpec, {
          repoName: row.repo_name,
          title: row.title,
          category,
        })
      : null,
    render_mode: normalizeRenderMode(row.render_mode),
    hero_landmark: row.hero_landmark,
    volume_id: row.volume_id ?? null,
    is_skipped: Boolean(row.is_skipped),
    committed_at: row.committed_at,
    created_at: row.created_at,
  };
}

function mapHeroRow(row: RawHeroRow): HeroSnapshot {
  return {
    id: row.id,
    version: row.version,
    frame_type: row.frame_type === "delta" ? "delta" : "keyframe",
    image_url: row.image_url,
    world_state_ledger: parseJsonField<WorldStateLedger>(
      row.world_state_ledger,
      {
        theme: "SalehSpace Clippings",
        zones: [],
        landmarks: [],
        summary: "",
      }
    ),
    beacons: sanitizeBeaconMap(row.beacons),
    volume_label: row.volume_label ?? null,
    status: normalizeHeroStatus(row.status),
    world_prompt: row.world_prompt ?? null,
    story_count: row.story_count,
    latest_story_id: row.latest_story_id,
    created_at: row.created_at,
  };
}

export async function getPublicStoriesPayload(
  storyLimit = 24,
  heroLimit = 12
): Promise<StoriesPayload> {
  const db = getDbOrNull();
  if (!db) return EMPTY_PAYLOAD;

  try {
    const [storyRows, heroRows, countRows] = await Promise.all([
      db<RawStoryRow[]>`
        SELECT
          id::text,
          session_key,
          repo_name,
          is_private,
          commit_shas,
          CASE WHEN is_private THEN NULL ELSE commit_url END AS commit_url,
          project_name,
          project_name_ar,
          project_tagline,
          project_tagline_ar,
          title,
          explanation,
          title_ar,
          explanation_ar,
          highlights,
          highlights_ar,
          category,
          significance::int,
          diff_stats,
          image_url,
          scene_spec,
          render_mode,
          hero_landmark,
          volume_id::text,
          COALESCE(is_skipped, FALSE) AS is_skipped,
          committed_at::text,
          created_at::text
        FROM commit_stories
        WHERE COALESCE(is_skipped, FALSE) = FALSE
        ORDER BY committed_at DESC
        LIMIT ${Math.max(1, Math.min(storyLimit, 60))}
      `,
      db<RawHeroRow[]>`
        SELECT
          id::text,
          version::int,
          frame_type,
          image_url,
          world_state_ledger,
          beacons,
          volume_label,
          status,
          world_prompt,
          story_count::int,
          latest_story_id::text,
          created_at::text
        FROM hero_snapshots
        WHERE COALESCE(status, 'published') = 'published'
        ORDER BY version DESC
        LIMIT ${Math.max(1, Math.min(heroLimit, 30))}
      `,
      db<Array<{ count: number }>>`
        SELECT COUNT(*)::int AS count FROM commit_stories WHERE COALESCE(is_skipped, FALSE) = FALSE
      `,
    ]);

    const stories = storyRows.map(mapStoryRow);
    const heroes = heroRows.map(mapHeroRow);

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

export async function getAdminClippingsData(): Promise<StoriesPayload> {
  const db = getDbOrNull();
  if (!db) throw new DatabaseNotConfiguredError();

  const [storyRows, heroRows, countRows] = await Promise.all([
    db<RawStoryRow[]>`
      SELECT
        id::text,
        session_key,
        repo_name,
        is_private,
        commit_shas,
        CASE WHEN is_private THEN NULL ELSE commit_url END AS commit_url,
        project_name,
        project_name_ar,
        project_tagline,
        project_tagline_ar,
        title,
        explanation,
        title_ar,
        explanation_ar,
        highlights,
        highlights_ar,
        category,
        significance::int,
        diff_stats,
        image_url,
        scene_spec,
        render_mode,
        hero_landmark,
        volume_id::text,
        COALESCE(is_skipped, FALSE) AS is_skipped,
        committed_at::text,
        created_at::text
      FROM commit_stories
      ORDER BY committed_at DESC
      LIMIT 60
    `,
    db<RawHeroRow[]>`
      SELECT
        id::text,
        version::int,
        frame_type,
        image_url,
        world_state_ledger,
        beacons,
        volume_label,
        status,
        world_prompt,
        story_count::int,
        latest_story_id::text,
        created_at::text
      FROM hero_snapshots
      ORDER BY version DESC
      LIMIT 30
    `,
    db<Array<{ count: number }>>`
      SELECT COUNT(*)::int AS count FROM commit_stories
    `,
  ]);

  const stories = storyRows.map(mapStoryRow);
  const heroes = heroRows.map(mapHeroRow);

  return {
    hero: heroes[0] ?? null,
    heroes,
    stories,
    totalStories: countRows[0]?.count ?? stories.length,
  };
}

export async function getHeroById(heroId: string): Promise<HeroSnapshot | null> {
  const db = getDbOrNull();
  if (!db) throw new DatabaseNotConfiguredError();

  const [row] = await db<RawHeroRow[]>`
    SELECT
      id::text,
      version::int,
      frame_type,
      image_url,
      world_state_ledger,
      beacons,
      volume_label,
      status,
      world_prompt,
      story_count::int,
      latest_story_id::text,
      created_at::text
    FROM hero_snapshots
    WHERE id = ${heroId}::uuid
    LIMIT 1
  `;
  return row ? mapHeroRow(row) : null;
}

export async function updateHeroVolumeMeta(
  heroId: string,
  updates: {
    beacons?: BeaconMap;
    volume_label?: string | null;
    status?: HeroStatus;
    world_prompt?: string | null;
  }
): Promise<HeroSnapshot | null> {
  const db = getDbOrNull();
  if (!db) throw new DatabaseNotConfiguredError();

  const existing = await getHeroById(heroId);
  if (!existing) return null;

  const nextBeacons =
    updates.beacons !== undefined ? sanitizeBeaconMap(updates.beacons) : existing.beacons;
  const nextLabel =
    updates.volume_label !== undefined ? updates.volume_label : existing.volume_label;
  const nextStatus =
    updates.status !== undefined ? normalizeHeroStatus(updates.status) : existing.status;
  const nextPrompt =
    updates.world_prompt !== undefined ? updates.world_prompt : existing.world_prompt;

  const [row] = await db<RawHeroRow[]>`
    UPDATE hero_snapshots
    SET
      beacons = ${JSON.stringify(nextBeacons)}::jsonb,
      volume_label = ${nextLabel},
      status = ${nextStatus},
      world_prompt = ${nextPrompt}
    WHERE id = ${heroId}::uuid
    RETURNING
      id::text,
      version::int,
      frame_type,
      image_url,
      world_state_ledger,
      beacons,
      volume_label,
      status,
      world_prompt,
      story_count::int,
      latest_story_id::text,
      created_at::text
  `;
  return row ? mapHeroRow(row) : null;
}

export async function createHeroVolumeSnapshot(input: {
  image_url: string;
  volume_label: string;
  status: HeroStatus;
  world_prompt: string | null;
  beacons: BeaconMap;
  stories: CommitStory[];
  candidates?: MuralCandidate[];
}): Promise<HeroSnapshot> {
  const db = getDbOrNull();
  if (!db) throw new DatabaseNotConfiguredError();

  const [latest] = await db<Array<{ version: number }>>`
    SELECT version::int FROM hero_snapshots ORDER BY version DESC LIMIT 1
  `;
  const nextVersion = (latest?.version || 0) + 1;
  const cleanBeacons = sanitizeBeaconMap(input.beacons);

  const cleanCandidates = Array.isArray(input.candidates)
    ? input.candidates.map((c) => ({
        ...c,
        beacons: c.beacons ? sanitizeBeaconMap(c.beacons) : undefined,
      }))
    : undefined;

  const ledger: WorldStateLedger = {
    theme: input.volume_label || `Volume ${nextVersion}`,
    zones: [...new Set(input.stories.map((s) => s.repo_name))],
    landmarks: input.stories.map((s) => ({
      zone: s.repo_name,
      element: s.hero_landmark || s.title,
      story_title: s.title,
      category: s.category,
      added_at: s.committed_at,
    })),
    summary: `${input.stories.length} clippings in ${input.volume_label || `Vol. ${nextVersion}`}.`,
    ...(cleanCandidates && cleanCandidates.length > 0 ? { candidates: cleanCandidates } : {}),
  };

  const latestStoryId = input.stories[0]?.id ?? null;

  const [row] = await db<RawHeroRow[]>`
    INSERT INTO hero_snapshots (
      version, frame_type, image_url, world_state_ledger,
      beacons, volume_label, status, world_prompt, story_count, latest_story_id
    ) VALUES (
      ${nextVersion},
      'keyframe',
      ${input.image_url},
      ${JSON.stringify(ledger)}::jsonb,
      ${JSON.stringify(cleanBeacons)}::jsonb,
      ${input.volume_label},
      ${normalizeHeroStatus(input.status)},
      ${input.world_prompt},
      ${input.stories.length},
      ${latestStoryId}::uuid
    )
    RETURNING
      id::text,
      version::int,
      frame_type,
      image_url,
      world_state_ledger,
      beacons,
      volume_label,
      status,
      world_prompt,
      story_count::int,
      latest_story_id::text,
      created_at::text
  `;

  if (row?.id && input.stories.length > 0) {
    const ids = input.stories.map((s) => s.id);
    await db`
      UPDATE commit_stories
      SET volume_id = ${row.id}::uuid
      WHERE id = ANY(${ids}::uuid[])
    `;
  }

  return mapHeroRow(row);
}

export async function replaceHeroVolumeImage(
  heroId: string,
  imageUrl: string
): Promise<HeroSnapshot | null> {
  const db = getDbOrNull();
  if (!db) throw new DatabaseNotConfiguredError();

  const [row] = await db<RawHeroRow[]>`
    UPDATE hero_snapshots
    SET image_url = ${imageUrl}
    WHERE id = ${heroId}::uuid
    RETURNING
      id::text,
      version::int,
      frame_type,
      image_url,
      world_state_ledger,
      beacons,
      volume_label,
      status,
      world_prompt,
      story_count::int,
      latest_story_id::text,
      created_at::text
  `;
  return row ? mapHeroRow(row) : null;
}

export async function upsertHeroVolumeCandidates(
  heroId: string,
  candidates: MuralCandidate[],
  replaceAll = false
): Promise<HeroSnapshot | null> {
  const db = getDbOrNull();
  if (!db) throw new DatabaseNotConfiguredError();

  const existing = await getHeroById(heroId);
  if (!existing) return null;

  const prevList = replaceAll ? [] : existing.world_state_ledger.candidates || [];
  const byId = new Map<string, MuralCandidate>();
  for (const item of prevList) {
    byId.set(item.id, item);
  }
  for (const item of candidates) {
    const clean: MuralCandidate = {
      ...item,
      beacons: item.beacons ? sanitizeBeaconMap(item.beacons) : undefined,
    };
    byId.set(clean.id, { ...(byId.get(clean.id) || {}), ...clean });
  }

  const nextLedger: WorldStateLedger = {
    ...existing.world_state_ledger,
    candidates: [...byId.values()],
  };

  const [row] = await db<RawHeroRow[]>`
    UPDATE hero_snapshots
    SET world_state_ledger = ${JSON.stringify(nextLedger)}::jsonb
    WHERE id = ${heroId}::uuid
    RETURNING
      id::text,
      version::int,
      frame_type,
      image_url,
      world_state_ledger,
      beacons,
      volume_label,
      status,
      world_prompt,
      story_count::int,
      latest_story_id::text,
      created_at::text
  `;
  return row ? mapHeroRow(row) : null;
}

export async function selectHeroVolumeCandidate(
  heroId: string,
  candidateId: string,
  overrideBeacons?: BeaconMap
): Promise<{ hero: HeroSnapshot; candidate: MuralCandidate; hadSavedBeacons: boolean } | null> {
  const db = getDbOrNull();
  if (!db) throw new DatabaseNotConfiguredError();

  const existing = await getHeroById(heroId);
  if (!existing) return null;

  const candidates = existing.world_state_ledger.candidates || [];
  const target = candidates.find(
    (c) => c.id === candidateId || c.label.toLowerCase() === candidateId.toLowerCase()
  );
  if (!target) return null;

  const updatedCandidates = candidates.map((c) => {
    if (c.image_url === existing.image_url && Object.keys(existing.beacons || {}).length > 0) {
      return { ...c, beacons: sanitizeBeaconMap(existing.beacons) };
    }
    if (c.id === target.id && overrideBeacons && Object.keys(overrideBeacons).length > 0) {
      return { ...c, beacons: sanitizeBeaconMap(overrideBeacons) };
    }
    return c;
  });

  const hadSavedBeacons = Boolean(target.beacons && Object.keys(target.beacons).length > 0);
  const nextBeacons = overrideBeacons
    ? sanitizeBeaconMap(overrideBeacons)
    : hadSavedBeacons
      ? sanitizeBeaconMap(target.beacons)
      : existing.beacons;
  const nextPrompt = target.world_prompt ?? existing.world_prompt;
  const nextLedger: WorldStateLedger = {
    ...existing.world_state_ledger,
    candidates: updatedCandidates,
  };

  const [row] = await db<RawHeroRow[]>`
    UPDATE hero_snapshots
    SET
      image_url = ${target.image_url},
      world_prompt = ${nextPrompt},
      beacons = ${JSON.stringify(nextBeacons)}::jsonb,
      world_state_ledger = ${JSON.stringify(nextLedger)}::jsonb
    WHERE id = ${heroId}::uuid
    RETURNING
      id::text,
      version::int,
      frame_type,
      image_url,
      world_state_ledger,
      beacons,
      volume_label,
      status,
      world_prompt,
      story_count::int,
      latest_story_id::text,
      created_at::text
  `;
  if (!row) return null;
  return { hero: mapHeroRow(row), candidate: target, hadSavedBeacons };
}

export async function renumberHeroVolumes(options?: {
  syncLabels?: boolean;
}): Promise<HeroSnapshot[]> {
  const db = getDbOrNull();
  if (!db) throw new DatabaseNotConfiguredError();

  const syncLabels = Boolean(options?.syncLabels);
  let remaining: RawHeroRow[] = [];

  await db.begin(async (tx) => {
    const sql = tx as unknown as typeof db;
    const ordered = await sql<Array<{ id: string }>>`
      SELECT id::text
      FROM hero_snapshots
      ORDER BY version ASC, created_at ASC
    `;

    // Two-pass update avoids UNIQUE(version) collisions during compaction
    for (let i = 0; i < ordered.length; i++) {
      await sql`
        UPDATE hero_snapshots
        SET version = ${-(i + 1)}
        WHERE id = ${ordered[i].id}::uuid
      `;
    }

    for (let i = 0; i < ordered.length; i++) {
      const nextVersion = i + 1;
      if (syncLabels) {
        await sql`
          UPDATE hero_snapshots
          SET version = ${nextVersion}, volume_label = ${`Vol. ${nextVersion}`}
          WHERE id = ${ordered[i].id}::uuid
        `;
      } else {
        await sql`
          UPDATE hero_snapshots
          SET version = ${nextVersion}
          WHERE id = ${ordered[i].id}::uuid
        `;
      }
    }

    remaining = await sql<RawHeroRow[]>`
      SELECT
        id::text,
        version::int,
        frame_type,
        image_url,
        world_state_ledger,
        beacons,
        volume_label,
        status,
        world_prompt,
        story_count::int,
        latest_story_id::text,
        created_at::text
      FROM hero_snapshots
      ORDER BY version DESC
    `;
  });

  return remaining.map(mapHeroRow);
}

export async function deleteHeroVolume(
  heroId: string,
  options?: { compactVersions?: boolean; syncLabels?: boolean }
): Promise<{ deleted: HeroSnapshot | null; remainingVolumes: HeroSnapshot[] }> {
  const db = getDbOrNull();
  if (!db) throw new DatabaseNotConfiguredError();

  const compactVersions = options?.compactVersions ?? true;
  const syncLabels = options?.syncLabels ?? false;

  let deletedRow: RawHeroRow | null = null;
  let remainingRows: RawHeroRow[] = [];

  await db.begin(async (tx) => {
    const sql = tx as unknown as typeof db;
    const [existing] = await sql<RawHeroRow[]>`
      SELECT
        id::text,
        version::int,
        frame_type,
        image_url,
        world_state_ledger,
        beacons,
        volume_label,
        status,
        world_prompt,
        story_count::int,
        latest_story_id::text,
        created_at::text
      FROM hero_snapshots
      WHERE id = ${heroId}::uuid
      LIMIT 1
    `;
    if (!existing) return;

    await sql`
      UPDATE commit_stories
      SET volume_id = NULL
      WHERE volume_id = ${heroId}::uuid
    `;

    await sql`
      DELETE FROM hero_snapshots
      WHERE id = ${heroId}::uuid
    `;
    deletedRow = existing;

    if (compactVersions) {
      const ordered = await sql<Array<{ id: string }>>`
        SELECT id::text
        FROM hero_snapshots
        ORDER BY version ASC, created_at ASC
      `;

      for (let i = 0; i < ordered.length; i++) {
        await sql`
          UPDATE hero_snapshots
          SET version = ${-(i + 1)}
          WHERE id = ${ordered[i].id}::uuid
        `;
      }

      for (let i = 0; i < ordered.length; i++) {
        const nextVersion = i + 1;
        if (syncLabels) {
          await sql`
            UPDATE hero_snapshots
            SET version = ${nextVersion}, volume_label = ${`Vol. ${nextVersion}`}
            WHERE id = ${ordered[i].id}::uuid
          `;
        } else {
          await sql`
            UPDATE hero_snapshots
            SET version = ${nextVersion}
            WHERE id = ${ordered[i].id}::uuid
          `;
        }
      }
    }

    remainingRows = await sql<RawHeroRow[]>`
      SELECT
        id::text,
        version::int,
        frame_type,
        image_url,
        world_state_ledger,
        beacons,
        volume_label,
        status,
        world_prompt,
        story_count::int,
        latest_story_id::text,
        created_at::text
      FROM hero_snapshots
      ORDER BY version DESC
    `;
  });

  return {
    deleted: deletedRow ? mapHeroRow(deletedRow) : null,
    remainingVolumes: remainingRows.map(mapHeroRow),
  };
}

export async function getStoryById(storyId: string): Promise<CommitStory | null> {
  const db = getDbOrNull();
  if (!db) throw new DatabaseNotConfiguredError();

  const [row] = await db<RawStoryRow[]>`
    SELECT
      id::text,
      session_key,
      repo_name,
      is_private,
      commit_shas,
      CASE WHEN is_private THEN NULL ELSE commit_url END AS commit_url,
      project_name,
      project_name_ar,
      project_tagline,
      project_tagline_ar,
      title,
      explanation,
      title_ar,
      explanation_ar,
      highlights,
      highlights_ar,
      category,
      significance::int,
      diff_stats,
      image_url,
      scene_spec,
      render_mode,
      hero_landmark,
      volume_id::text,
      COALESCE(is_skipped, FALSE) AS is_skipped,
      committed_at::text,
      created_at::text
    FROM commit_stories
    WHERE id = ${storyId}::uuid
    LIMIT 1
  `;
  return row ? mapStoryRow(row) : null;
}

export async function updateCommitStoryContent(
  storyId: string,
  updates: {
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
  }
): Promise<CommitStory | null> {
  const db = getDbOrNull();
  if (!db) throw new DatabaseNotConfiguredError();

  const existing = await getStoryById(storyId);
  if (!existing) return null;

  const nextProjectName =
    updates.project_name !== undefined ? (updates.project_name?.trim() || null) : existing.project_name;
  const nextProjectNameAr =
    updates.project_name_ar !== undefined ? (updates.project_name_ar?.trim() || null) : existing.project_name_ar;
  const nextTagline =
    updates.project_tagline !== undefined ? (updates.project_tagline?.trim() || null) : existing.project_tagline;
  const nextTaglineAr =
    updates.project_tagline_ar !== undefined ? (updates.project_tagline_ar?.trim() || null) : existing.project_tagline_ar;
  const nextTitle = updates.title !== undefined ? updates.title.trim() || existing.title : existing.title;
  const nextExplanation =
    updates.explanation !== undefined ? updates.explanation.trim() || existing.explanation : existing.explanation;
  const nextTitleAr =
    updates.title_ar !== undefined ? (updates.title_ar?.trim() || null) : existing.title_ar;
  const nextExplanationAr =
    updates.explanation_ar !== undefined ? (updates.explanation_ar?.trim() || null) : existing.explanation_ar;
  const nextHighlights =
    updates.highlights !== undefined ? parseStringArray(updates.highlights) : existing.highlights;
  const nextHighlightsAr =
    updates.highlights_ar !== undefined ? parseStringArray(updates.highlights_ar) : existing.highlights_ar;
  const nextSkipped =
    updates.is_skipped !== undefined ? Boolean(updates.is_skipped) : existing.is_skipped;

  const [row] = await db<RawStoryRow[]>`
    UPDATE commit_stories
    SET
      project_name = ${nextProjectName},
      project_name_ar = ${nextProjectNameAr},
      project_tagline = ${nextTagline},
      project_tagline_ar = ${nextTaglineAr},
      title = ${nextTitle},
      explanation = ${nextExplanation},
      title_ar = ${nextTitleAr},
      explanation_ar = ${nextExplanationAr},
      highlights = ${JSON.stringify(nextHighlights)}::jsonb,
      highlights_ar = ${JSON.stringify(nextHighlightsAr)}::jsonb,
      is_skipped = ${nextSkipped}
    WHERE id = ${storyId}::uuid
    RETURNING
      id::text,
      session_key,
      repo_name,
      is_private,
      commit_shas,
      CASE WHEN is_private THEN NULL ELSE commit_url END AS commit_url,
      project_name,
      project_name_ar,
      project_tagline,
      project_tagline_ar,
      title,
      explanation,
      title_ar,
      explanation_ar,
      highlights,
      highlights_ar,
      category,
      significance::int,
      diff_stats,
      image_url,
      scene_spec,
      render_mode,
      hero_landmark,
      volume_id::text,
      COALESCE(is_skipped, FALSE) AS is_skipped,
      committed_at::text,
      created_at::text
  `;
  return row ? mapStoryRow(row) : null;
}

export async function deleteCommitStory(storyId: string): Promise<boolean> {
  const db = getDbOrNull();
  if (!db) throw new DatabaseNotConfiguredError();

  let deleted = false;
  await db.begin(async (tx) => {
    const sql = tx as unknown as typeof db;
    await sql`
      UPDATE hero_snapshots
      SET beacons = beacons - ${storyId}
      WHERE beacons ? ${storyId}
    `;
    const rows = await sql<Array<{ id: string }>>`
      DELETE FROM commit_stories
      WHERE id = ${storyId}::uuid
      RETURNING id::text
    `;
    deleted = rows.length > 0;
  });
  return deleted;
}

interface RawRepoPolicyRow {
  mode: string;
  included_repos: string[] | null;
  excluded_repos: string[] | null;
  include_private: boolean;
  include_forks: boolean;
  include_archived: boolean;
  pattern_rules: unknown;
  updated_at: string;
}

async function ensureRepoPolicyTable() {
  const db = getDbOrNull();
  if (!db) throw new DatabaseNotConfiguredError();
  await db`
    CREATE TABLE IF NOT EXISTS clippings_repo_policy (
      key TEXT PRIMARY KEY,
      mode TEXT NOT NULL DEFAULT 'exclude_selected',
      included_repos TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
      excluded_repos TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
      include_private BOOLEAN NOT NULL DEFAULT FALSE,
      include_forks BOOLEAN NOT NULL DEFAULT FALSE,
      include_archived BOOLEAN NOT NULL DEFAULT FALSE,
      pattern_rules JSONB NOT NULL DEFAULT '[]'::jsonb,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
}

export async function getRepoFetchPolicy(): Promise<RepoFetchPolicy> {
  const db = getDbOrNull();
  if (!db) return { ...DEFAULT_REPO_POLICY };

  try {
    const [row] = await db<RawRepoPolicyRow[]>`
      SELECT
        mode,
        included_repos,
        excluded_repos,
        include_private,
        include_forks,
        include_archived,
        pattern_rules,
        updated_at::text
      FROM clippings_repo_policy
      WHERE key = 'github_account'
      LIMIT 1
    `;
    if (!row) return { ...DEFAULT_REPO_POLICY };
    return sanitizeRepoFetchPolicy({
      ...row,
      pattern_rules: parseJsonField(row.pattern_rules, []),
    });
  } catch (error) {
    if (isMissingSchemaError(error)) {
      return { ...DEFAULT_REPO_POLICY };
    }
    console.error("getRepoFetchPolicy failed:", error);
    return { ...DEFAULT_REPO_POLICY };
  }
}

export async function saveRepoFetchPolicy(
  input: unknown
): Promise<RepoFetchPolicy> {
  const db = getDbOrNull();
  if (!db) throw new DatabaseNotConfiguredError();

  const clean = sanitizeRepoFetchPolicy(input);
  await ensureRepoPolicyTable();

  const [row] = await db<RawRepoPolicyRow[]>`
    INSERT INTO clippings_repo_policy (
      key,
      mode,
      included_repos,
      excluded_repos,
      include_private,
      include_forks,
      include_archived,
      pattern_rules,
      updated_at
    ) VALUES (
      'github_account',
      ${clean.mode},
      ${clean.included_repos},
      ${clean.excluded_repos},
      ${clean.include_private},
      ${clean.include_forks},
      ${clean.include_archived},
      ${JSON.stringify(clean.pattern_rules)}::jsonb,
      NOW()
    )
    ON CONFLICT (key) DO UPDATE SET
      mode = EXCLUDED.mode,
      included_repos = EXCLUDED.included_repos,
      excluded_repos = EXCLUDED.excluded_repos,
      include_private = EXCLUDED.include_private,
      include_forks = EXCLUDED.include_forks,
      include_archived = EXCLUDED.include_archived,
      pattern_rules = EXCLUDED.pattern_rules,
      updated_at = NOW()
    RETURNING
      mode,
      included_repos,
      excluded_repos,
      include_private,
      include_forks,
      include_archived,
      pattern_rules,
      updated_at::text
  `;

  return sanitizeRepoFetchPolicy({
    ...row,
    pattern_rules: parseJsonField(row?.pattern_rules, []),
  });
}

export interface RepoActivityStat {
  repo_key: string;
  story_count: number;
  raw_commit_count: number;
  latest_story_at: string | null;
  is_private: boolean;
}

export async function getRepoActivityStats(): Promise<RepoActivityStat[]> {
  const db = getDbOrNull();
  if (!db) return [];

  try {
    const [storyRows, commitRows] = await Promise.all([
      db<
        Array<{
          repo_name: string;
          story_count: number;
          latest_story_at: string | null;
          is_private: boolean;
        }>
      >`
        SELECT
          repo_name,
          COUNT(*)::int AS story_count,
          MAX(committed_at)::text AS latest_story_at,
          BOOL_OR(is_private) AS is_private
        FROM commit_stories
        GROUP BY repo_name
      `,
      db<
        Array<{
          repo_full_name: string;
          raw_commit_count: number;
          is_private: boolean;
        }>
      >`
        SELECT
          repo_full_name,
          COUNT(*)::int AS raw_commit_count,
          BOOL_OR(is_private) AS is_private
        FROM raw_commits
        GROUP BY repo_full_name
      `,
    ]);

    const map = new Map<string, RepoActivityStat>();
    for (const s of storyRows) {
      const key = s.repo_name.trim().toLowerCase();
      if (!key) continue;
      map.set(key, {
        repo_key: s.repo_name.trim(),
        story_count: s.story_count,
        raw_commit_count: 0,
        latest_story_at: s.latest_story_at,
        is_private: Boolean(s.is_private),
      });
    }

    for (const c of commitRows) {
      const full = c.repo_full_name.trim();
      const shortName = full.includes("/") ? full.split("/").pop() || full : full;
      const key = shortName.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.raw_commit_count += c.raw_commit_count;
        existing.is_private = existing.is_private || Boolean(c.is_private);
      } else {
        map.set(key, {
          repo_key: full,
          story_count: 0,
          raw_commit_count: c.raw_commit_count,
          latest_story_at: null,
          is_private: Boolean(c.is_private),
        });
      }
    }

    return [...map.values()];
  } catch (error) {
    if (isMissingSchemaError(error)) return [];
    console.error("getRepoActivityStats failed:", error);
    return [];
  }
}

export interface SyncContext {
  lastSyncedAt: string | null;
  knownShas: string[];
  totalStories: number;
  latestHero: HeroSnapshot | null;
  styleAnchorUrl: string | null;
  repoPolicy: RepoFetchPolicy;
}

export async function getStorySyncContext(): Promise<SyncContext> {
  const db = getDbOrNull();
  if (!db) {
    throw new DatabaseNotConfiguredError();
  }

  const [stateRows, shaRows, countRows, heroRows, firstStoryRows, repoPolicy] =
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
      db<RawHeroRow[]>`
        SELECT
          id::text,
          version::int,
          frame_type,
          image_url,
          world_state_ledger,
          beacons,
          volume_label,
          status,
          world_prompt,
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
      getRepoFetchPolicy(),
    ]);

  const latestHeroRow = heroRows[0];
  const latestHero: HeroSnapshot | null = latestHeroRow ? mapHeroRow(latestHeroRow) : null;

  return {
    lastSyncedAt: stateRows[0]?.last_synced_at ?? null,
    knownShas: shaRows.map((r) => r.sha),
    totalStories: countRows[0]?.count ?? 0,
    latestHero,
    styleAnchorUrl: firstStoryRows[0]?.image_url ?? null,
    repoPolicy,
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
            project_name, project_name_ar, project_tagline, project_tagline_ar,
            title, explanation, title_ar, explanation_ar, highlights, highlights_ar,
            category, significance, diff_stats,
            image_url, visual_prompt, scene_spec, render_mode, hero_landmark, committed_at
          ) VALUES (
            ${story.session_key},
            ${story.repo_name},
            ${story.is_private},
            ${story.commit_shas},
            ${commitUrl},
            ${story.project_name ?? null},
            ${story.project_name_ar ?? null},
            ${story.project_tagline ?? null},
            ${story.project_tagline_ar ?? null},
            ${story.title},
            ${story.explanation},
            ${story.title_ar ?? null},
            ${story.explanation_ar ?? null},
            ${JSON.stringify(parseStringArray(story.highlights))}::jsonb,
            ${JSON.stringify(parseStringArray(story.highlights_ar))}::jsonb,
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
            project_name = COALESCE(EXCLUDED.project_name, commit_stories.project_name),
            project_name_ar = COALESCE(EXCLUDED.project_name_ar, commit_stories.project_name_ar),
            project_tagline = COALESCE(EXCLUDED.project_tagline, commit_stories.project_tagline),
            project_tagline_ar = COALESCE(EXCLUDED.project_tagline_ar, commit_stories.project_tagline_ar),
            title = EXCLUDED.title,
            explanation = EXCLUDED.explanation,
            title_ar = COALESCE(EXCLUDED.title_ar, commit_stories.title_ar),
            explanation_ar = COALESCE(EXCLUDED.explanation_ar, commit_stories.explanation_ar),
            highlights = CASE WHEN EXCLUDED.highlights = '[]'::jsonb THEN commit_stories.highlights ELSE EXCLUDED.highlights END,
            highlights_ar = CASE WHEN EXCLUDED.highlights_ar = '[]'::jsonb THEN commit_stories.highlights_ar ELSE EXCLUDED.highlights_ar END,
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
      const cleanBeacons = sanitizeBeaconMap(payload.hero.beacons || {});
      const status = normalizeHeroStatus(payload.hero.status);

      await sql`
        INSERT INTO hero_snapshots (
          version, frame_type, image_url, world_state_ledger,
          beacons, volume_label, status, world_prompt, story_count, latest_story_id
        ) VALUES (
          ${payload.hero.version},
          ${payload.hero.frame_type === "delta" ? "delta" : "keyframe"},
          ${payload.hero.image_url},
          ${JSON.stringify(payload.hero.world_state_ledger || {})}::jsonb,
          ${JSON.stringify(cleanBeacons)}::jsonb,
          ${payload.hero.volume_label ?? null},
          ${status},
          ${payload.hero.world_prompt ?? null},
          ${payload.hero.story_count},
          ${latestStoryId}::uuid
        )
        ON CONFLICT (version) DO UPDATE SET
          frame_type = EXCLUDED.frame_type,
          image_url = EXCLUDED.image_url,
          world_state_ledger = EXCLUDED.world_state_ledger,
          beacons = CASE
            WHEN EXCLUDED.beacons = '{}'::jsonb THEN hero_snapshots.beacons
            ELSE EXCLUDED.beacons
          END,
          volume_label = COALESCE(EXCLUDED.volume_label, hero_snapshots.volume_label),
          status = EXCLUDED.status,
          world_prompt = COALESCE(EXCLUDED.world_prompt, hero_snapshots.world_prompt),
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
