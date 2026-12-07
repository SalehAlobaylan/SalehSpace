#!/usr/bin/env node
/**
 * Account-Wide GitHub Commit Story & Living Hero Sync Pipeline
 *
 * Polls all pushed repos on your GitHub account (public + optional redacted private),
 * filters noise, coalesces commit bursts into Work Sessions, analyzes diffs with a text LLM,
 * generates descriptive drawings with OpenAI Images API (default: gpt-image-2.6),
 * evolves the Comprehensive Hero using an I-Frame / P-Frame codec strategy,
 * stores images in Cloudflare R2 (or local public/generated/stories/ in dev),
 * and ingests results into SalehSpace.
 *
 * Usage:
 *   node scripts/syncCommitStories.mjs --dry-run --since-days 14
 *   node scripts/syncCommitStories.mjs --since-days 7 --max-stories 3
 *   node scripts/syncCommitStories.mjs --force-hero
 */

import { createHash, createHmac } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const envPath = path.join(process.cwd(), ".env");
if (existsSync(envPath) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(envPath);
}

const GITHUB_API = "https://api.github.com";
const OPENAI_API = process.env.OPENAI_BASE_URL?.replace(/\/+$/, "") || "https://api.openai.com/v1";
const USE_DEEPSEEK = Boolean(process.env.DEEPSEEK_API_KEY?.trim());
const TEXT_API_BASE = USE_DEEPSEEK
  ? process.env.DEEPSEEK_BASE_URL?.replace(/\/+$/, "") || "https://api.deepseek.com/v1"
  : OPENAI_API;
const TEXT_PROVIDER = USE_DEEPSEEK ? "DeepSeek" : "OpenAI";

const DEFAULT_USERNAME = process.env.GITHUB_USERNAME?.trim() || "salehalobaylan";
const INCLUDE_PRIVATE = process.env.INCLUDE_PRIVATE_REPOS === "true";
const TEXT_MODEL = USE_DEEPSEEK
  ? process.env.DEEPSEEK_MODEL?.trim() || "deepseek-chat"
  : process.env.OPENAI_TEXT_MODEL?.trim() || "gpt-4.1-mini";
const CONFIGURED_RENDER_MODE = (process.env.RENDER_MODE?.trim() || "image").toLowerCase();
const CONFIGURED_IMAGE_PROVIDER = (process.env.IMAGE_PROVIDER?.trim() || "auto").toLowerCase();
const CF_IMAGE_MODEL = process.env.CF_IMAGE_MODEL?.trim() || "@cf/black-forest-labs/flux-1-schnell";
const OPENAI_IMAGE_MODEL = process.env.OPENAI_IMAGE_MODEL?.trim() || "gpt-image-1";
const GEMINI_IMAGE_MODEL = process.env.GEMINI_IMAGE_MODEL?.trim() || "gemini-2.5-flash-image";
const TOGETHER_IMAGE_MODEL = process.env.TOGETHER_IMAGE_MODEL?.trim() || "black-forest-labs/FLUX.1-schnell";
const POLLINATIONS_MODEL = process.env.POLLINATIONS_MODEL?.trim() || "flux";
const HERO_UPDATE_EVERY_N = Math.max(1, Number(process.env.HERO_UPDATE_EVERY_N || "3"));
const HERO_KEYFRAME_EVERY_K = Math.max(2, Number(process.env.HERO_KEYFRAME_EVERY_K || "5"));
const MIN_CHANGED_LINES = Math.max(1, Number(process.env.MIN_CHANGED_LINES || "15"));
const MIN_SIGNIFICANCE = Math.max(1, Math.min(5, Number(process.env.MIN_SIGNIFICANCE || "3")));
const SESSION_WINDOW_HOURS = Math.max(1, Number(process.env.SESSION_WINDOW_HOURS || "3"));

const LOCKFILE_RE = /(?:^|\/)(?:package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|go\.sum|Cargo\.lock|poetry\.lock|Gemfile\.lock|composer\.lock)$/i;
const BINARY_OR_GENERATED_RE = /\.(?:png|jpe?g|webp|gif|ico|svg|woff2?|ttf|otf|pdf|zip|mp4|mp3|wav|map|min\.js|min\.css)$/i;
const BOT_RE = /\b(bot|dependabot|renovate|github-actions)\b/i;

const STYLE_BIBLE = [
  "Joyful, optimistic, adult editorial illustration in the style of The New Yorker, Monocle magazine, and refined French ligne claire hand-drawn ink linework with warm sunlit watercolor and gouache washes on bright warm ivory paper (#FDF8EE).",
  "Rich, positive, intelligent storytelling — lively and human, never childish, never crayon or stick-figure art, never dark or dystopian, and NO floating islands and NO 3D renders.",
  "Harmonious sunlit palette: luminous teal (#0B7A75), bright turquoise (#40E0D0), warm honey gold (#FFB703), soft terracotta (#E07A5F), and crisp fine ink lines.",
  "Wide 16:9 panoramic composition filling the full page edge-to-edge.",
  "Strictly ZERO text, ZERO letters, ZERO numbers, ZERO labels, and ZERO watermarks.",
].join(" ");

function parseArgs(argv) {
  const args = {
    dryRun: false,
    sinceDays: null,
    maxStories: Math.max(1, Number(process.env.MAX_STORIES_PER_RUN || "3")),
    forceHero: false,
    localDb: false,
    backfill3d: false,
    backfillImages: false,
    regenerateImages: false,
    heroOnly: false,
    renderMode: null,
    imageProvider: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--dry-run") args.dryRun = true;
    else if (a === "--force-hero") args.forceHero = true;
    else if (a === "--local-db") args.localDb = true;
    else if (a === "--backfill-3d") args.backfill3d = true;
    else if (a === "--backfill-images") args.backfillImages = true;
    else if (a === "--regenerate-images") args.regenerateImages = true;
    else if (a === "--hero-only") args.heroOnly = true;
    else if (a === "--since-days" && argv[i + 1]) {
      args.sinceDays = Number(argv[++i]);
    } else if (a === "--max-stories" && argv[i + 1]) {
      args.maxStories = Math.max(1, Number(argv[++i]));
    } else if (a === "--render-mode" && argv[i + 1]) {
      args.renderMode = argv[++i].trim().toLowerCase();
    } else if (a === "--image-provider" && argv[i + 1]) {
      args.imageProvider = argv[++i].trim().toLowerCase();
    }
  }
  return args;
}

function resolveRenderMode(overrideMode) {
  const m = (overrideMode || CONFIGURED_RENDER_MODE || "image").toLowerCase();
  if (m === "image" || m === "hybrid" || m === "3d") return m;
  return "image";
}

function resolveImageBackend(overrideProvider) {
  const requested = overrideProvider || CONFIGURED_IMAGE_PROVIDER;
  if (requested === "gemini") return { provider: "gemini", model: GEMINI_IMAGE_MODEL };
  if (requested === "openai") return { provider: "openai", model: OPENAI_IMAGE_MODEL };
  if (requested === "cloudflare" || requested === "cf") return { provider: "cloudflare", model: CF_IMAGE_MODEL };
  if (requested === "together") return { provider: "together", model: TOGETHER_IMAGE_MODEL };
  if (requested === "pollinations") return { provider: "pollinations", model: POLLINATIONS_MODEL };

  // auto: Gemini Image (best ligne claire editorial craft + reference locking) -> OpenAI -> Cloudflare -> Together -> Pollinations
  if (process.env.GEMINI_API_KEY?.trim()) return { provider: "gemini", model: GEMINI_IMAGE_MODEL };
  if (process.env.OPENAI_API_KEY?.trim()) return { provider: "openai", model: OPENAI_IMAGE_MODEL };
  if ((process.env.CF_ACCOUNT_ID?.trim() || process.env.R2_ACCOUNT_ID?.trim()) && process.env.CF_AI_TOKEN?.trim()) {
    return { provider: "cloudflare", model: CF_IMAGE_MODEL };
  }
  if (process.env.TOGETHER_API_KEY?.trim()) return { provider: "together", model: TOGETHER_IMAGE_MODEL };
  if (process.env.POLLINATIONS_API_KEY?.trim()) return { provider: "pollinations", model: POLLINATIONS_MODEL };
  return { provider: "gemini", model: GEMINI_IMAGE_MODEL };
}

function getGithubHeaders() {
  const token = process.env.GH_ACCOUNT_TOKEN?.trim() || process.env.GITHUB_TOKEN?.trim();
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "SalehSpace-CommitStories/1.0",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function ghFetchJson(url) {
  const res = await fetch(url, { headers: getGithubHeaders() });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`GitHub API ${res.status} for ${url}: ${body.slice(0, 240)}`);
  }
  return res.json();
}

// ============================================================================
// 1. Sync Context & Persistence (HTTP Ingest API or direct local Postgres)
// ============================================================================

async function loadSyncContext(args) {
  const siteUrl = process.env.SITE_URL?.replace(/\/+$/, "");
  const ingestSecret = process.env.STORIES_INGEST_SECRET?.trim();

  if (!args.localDb && siteUrl && ingestSecret) {
    try {
      const res = await fetch(`${siteUrl}/api/stories/ingest`, {
        headers: { Authorization: `Bearer ${ingestSecret}` },
      });
      if (res.ok) {
        return res.json();
      }
      console.warn(`Warning: GET ${siteUrl}/api/stories/ingest returned ${res.status}; falling back to DB/empty context.`);
    } catch (err) {
      console.warn(`Warning: could not reach ${siteUrl}/api/stories/ingest (${err.message}); falling back to DB/empty context.`);
    }
  }

  const databaseUrl =
    process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL;
  if (databaseUrl) {
    try {
      const { default: postgres } = await import("postgres");
      const sql = postgres(databaseUrl, { prepare: false, max: 1 });
      try {
        const [stateRows, shaRows, countRows, heroRows, firstStoryRows] = await Promise.all([
          sql`SELECT last_synced_at::text FROM story_sync_state WHERE key = 'github_account' LIMIT 1`,
          sql`SELECT sha FROM raw_commits ORDER BY committed_at DESC LIMIT 2000`,
          sql`SELECT COUNT(*)::int AS count FROM commit_stories`,
          sql`SELECT id::text, version::int, frame_type, image_url, world_state_ledger, story_count::int, latest_story_id::text, created_at::text FROM hero_snapshots ORDER BY version DESC LIMIT 1`,
          sql`SELECT image_url FROM commit_stories ORDER BY committed_at ASC LIMIT 1`,
        ]);
        let repoPolicy = null;
        try {
          const [policyRow] = await sql`
            SELECT mode, included_repos, excluded_repos, include_private, include_forks, include_archived, pattern_rules
            FROM clippings_repo_policy
            WHERE key = 'github_account'
            LIMIT 1
          `;
          if (policyRow) {
            repoPolicy = {
              ...policyRow,
              pattern_rules:
                typeof policyRow.pattern_rules === "string"
                  ? JSON.parse(policyRow.pattern_rules)
                  : policyRow.pattern_rules || [],
            };
          }
        } catch {
          // clippings_repo_policy table may not be migrated yet
        }
        const h = heroRows[0];
        return {
          lastSyncedAt: stateRows[0]?.last_synced_at ?? null,
          knownShas: shaRows.map((r) => r.sha),
          totalStories: countRows[0]?.count ?? 0,
          latestHero: h
            ? {
                ...h,
                world_state_ledger:
                  typeof h.world_state_ledger === "string"
                    ? JSON.parse(h.world_state_ledger)
                    : h.world_state_ledger || {},
              }
            : null,
          styleAnchorUrl: firstStoryRows[0]?.image_url ?? null,
          repoPolicy,
        };
      } finally {
        await sql.end({ timeout: 5 });
      }
    } catch (err) {
      console.warn(`Warning: local DB sync context lookup skipped (${err.message}).`);
    }
  }

  return {
    lastSyncedAt: null,
    knownShas: [],
    totalStories: 0,
    latestHero: null,
    styleAnchorUrl: null,
  };
}

async function submitIngestPayload(payload, args) {
  const siteUrl = process.env.SITE_URL?.replace(/\/+$/, "");
  const ingestSecret = process.env.STORIES_INGEST_SECRET?.trim();

  if (!args.localDb && siteUrl && ingestSecret) {
    const res = await fetch(`${siteUrl}/api/stories/ingest`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ingestSecret}`,
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(`POST /api/stories/ingest failed (${res.status}): ${txt.slice(0, 300)}`);
    }
    return res.json();
  }

  // Direct Postgres fallback when running locally with DATABASE_URL
  const databaseUrl =
    process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL;
  if (!databaseUrl) {
    console.log("No SITE_URL+STORIES_INGEST_SECRET or DATABASE_URL set; skipping remote ingest.");
    return { ok: true, skippedIngest: true };
  }

  const { default: postgres } = await import("postgres");
  const sql = postgres(databaseUrl, { prepare: false, max: 1 });
  try {
    const sessionKeyToId = new Map();
    await sql.begin(async (tx) => {
      for (const story of payload.stories || []) {
        const [row] = await tx`
          INSERT INTO commit_stories (
            session_key, repo_name, is_private, commit_shas, commit_url,
            project_name, project_name_ar, project_tagline, project_tagline_ar,
            title, explanation, title_ar, explanation_ar, highlights, highlights_ar,
            category, significance, diff_stats,
            image_url, visual_prompt, scene_spec, render_mode, hero_landmark, committed_at
          ) VALUES (
            ${story.session_key}, ${story.repo_name}, ${story.is_private},
            ${story.commit_shas}, ${story.is_private ? null : story.commit_url ?? null},
            ${story.project_name ?? null}, ${story.project_name_ar ?? null},
            ${story.project_tagline ?? null}, ${story.project_tagline_ar ?? null},
            ${story.title}, ${story.explanation}, ${story.title_ar ?? null}, ${story.explanation_ar ?? null},
            ${JSON.stringify(story.highlights || [])}::jsonb, ${JSON.stringify(story.highlights_ar || [])}::jsonb,
            ${story.category}, ${story.significance},
            ${JSON.stringify(story.diff_stats || {})}::jsonb, ${story.image_url ?? null},
            ${story.visual_prompt}, ${story.scene_spec ? JSON.stringify(story.scene_spec) : null}::jsonb,
            ${story.render_mode || "3d"}, ${story.hero_landmark ?? null}, ${story.committed_at}::timestamptz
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
            image_url = COALESCE(EXCLUDED.image_url, commit_stories.image_url),
            scene_spec = COALESCE(EXCLUDED.scene_spec, commit_stories.scene_spec),
            render_mode = EXCLUDED.render_mode,
            hero_landmark = EXCLUDED.hero_landmark
          RETURNING id::text
        `;
        if (row?.id) sessionKeyToId.set(story.session_key, row.id);
      }

      for (const raw of payload.raw_commits || []) {
        const storyId = raw.story_session_key ? sessionKeyToId.get(raw.story_session_key) ?? null : null;
        await tx`
          INSERT INTO raw_commits (
            sha, repo_full_name, is_private, branch, message,
            files_changed, additions, deletions, committed_at, status, story_id
          ) VALUES (
            ${raw.sha}, ${raw.repo_full_name}, ${raw.is_private}, ${raw.branch ?? null},
            ${raw.message ? raw.message.slice(0, 500) : null}, ${raw.files_changed ?? 0},
            ${raw.additions ?? 0}, ${raw.deletions ?? 0}, ${raw.committed_at}::timestamptz,
            ${raw.status}, ${storyId}::uuid
          )
          ON CONFLICT (sha) DO UPDATE SET
            status = EXCLUDED.status,
            story_id = COALESCE(EXCLUDED.story_id, raw_commits.story_id)
        `;
      }

      if (payload.hero) {
        const latestStoryId = payload.hero.latest_story_session_key
          ? sessionKeyToId.get(payload.hero.latest_story_session_key) ?? null
          : null;
        await tx`
          INSERT INTO hero_snapshots (
            version, frame_type, image_url, world_state_ledger,
            beacons, volume_label, status, world_prompt, story_count, latest_story_id
          ) VALUES (
            ${payload.hero.version}, ${payload.hero.frame_type}, ${payload.hero.image_url},
            ${JSON.stringify(payload.hero.world_state_ledger || {})}::jsonb,
            ${JSON.stringify(payload.hero.beacons || {})}::jsonb,
            ${payload.hero.volume_label ?? null},
            ${payload.hero.status || "draft"},
            ${payload.hero.world_prompt ?? null},
            ${payload.hero.story_count}, ${latestStoryId}::uuid
          )
          ON CONFLICT (version) DO UPDATE SET
            frame_type = EXCLUDED.frame_type,
            image_url = EXCLUDED.image_url,
            world_state_ledger = EXCLUDED.world_state_ledger,
            beacons = CASE WHEN EXCLUDED.beacons = '{}'::jsonb THEN hero_snapshots.beacons ELSE EXCLUDED.beacons END,
            volume_label = COALESCE(EXCLUDED.volume_label, hero_snapshots.volume_label),
            status = EXCLUDED.status,
            world_prompt = COALESCE(EXCLUDED.world_prompt, hero_snapshots.world_prompt),
            story_count = EXCLUDED.story_count
        `;
      }

      if (payload.last_synced_at) {
        await tx`
          INSERT INTO story_sync_state (key, last_synced_at, updated_at)
          VALUES ('github_account', ${payload.last_synced_at}::timestamptz, NOW())
          ON CONFLICT (key) DO UPDATE SET
            last_synced_at = GREATEST(story_sync_state.last_synced_at, EXCLUDED.last_synced_at),
            updated_at = NOW()
        `;
      }
    });
    return { ok: true, localDb: true };
  } finally {
    await sql.end({ timeout: 5 });
  }
}

// ============================================================================
// 2. Account-Wide Repo & Commit Polling + Noise Filtering + Coalescing
// ============================================================================

function normalizeRepoKey(raw) {
  let clean = String(raw || "").trim().toLowerCase();
  for (const prefix of ["https://github.com/", "http://github.com/", "github.com/"]) {
    if (clean.startsWith(prefix)) clean = clean.slice(prefix.length);
  }
  if (clean.endsWith(".git")) clean = clean.slice(0, -4);
  return clean.replace(/^\/+|\/+$/g, "");
}

function matchesGlobPattern(value, pattern) {
  const text = String(value || "").trim().toLowerCase();
  const pat = String(pattern || "").trim().toLowerCase();
  if (!pat) return false;
  let ti = 0;
  let pi = 0;
  let starIdx = -1;
  let matchIdx = 0;
  while (ti < text.length) {
    if (pi < pat.length && (pat[pi] === "?" || pat[pi] === text[ti])) {
      ti++;
      pi++;
    } else if (pi < pat.length && pat[pi] === "*") {
      starIdx = pi;
      matchIdx = ti;
      pi++;
    } else if (starIdx !== -1) {
      pi = starIdx + 1;
      matchIdx++;
      ti = matchIdx;
    } else {
      return false;
    }
  }
  while (pi < pat.length && pat[pi] === "*") pi++;
  return pi === pat.length;
}

function repoMatchesEntry(repo, entry) {
  const normEntry = normalizeRepoKey(entry);
  if (!normEntry) return false;
  const repoName = normalizeRepoKey(repo.name);
  const fullName = normalizeRepoKey(repo.full_name);
  if (normEntry.includes("/")) {
    return fullName === normEntry || normEntry.split("/").pop() === repoName;
  }
  return repoName === normEntry || fullName.split("/").pop() === normEntry;
}

function evaluateRepoWithPolicy(repo, policy) {
  const includedList = Array.isArray(policy?.included_repos) ? policy.included_repos : [];
  const excludedList = Array.isArray(policy?.excluded_repos) ? policy.excluded_repos : [];
  const patternRules = Array.isArray(policy?.pattern_rules) ? policy.pattern_rules : [];
  const mode = policy?.mode === "include_only" ? "include_only" : "exclude_selected";
  const allowPrivate = policy ? Boolean(policy.include_private) : INCLUDE_PRIVATE;
  const allowForks = Boolean(policy?.include_forks);
  const allowArchived = Boolean(policy?.include_archived);

  if (includedList.some((e) => repoMatchesEntry(repo, e))) {
    return { included: true, reason: "manual_include" };
  }
  if (excludedList.some((e) => repoMatchesEntry(repo, e))) {
    return { included: false, reason: "manual_exclude" };
  }
  for (const rule of patternRules) {
    if (!rule?.pattern) continue;
    if (matchesGlobPattern(repo.name, rule.pattern) || matchesGlobPattern(repo.full_name, rule.pattern)) {
      return { included: rule.action === "include", reason: `pattern:${rule.pattern}` };
    }
  }
  if (repo.fork && !allowForks) return { included: false, reason: "fork_filter" };
  if (repo.archived && !allowArchived) return { included: false, reason: "archived_filter" };
  if (repo.private && !allowPrivate) return { included: false, reason: "private_filter" };
  if (mode === "include_only") return { included: false, reason: "allowlist_mode" };
  return { included: true, reason: "default_mode" };
}

async function fetchAccountRepos(repoPolicy) {
  const hasToken = Boolean(process.env.GH_ACCOUNT_TOKEN?.trim() || process.env.GITHUB_TOKEN?.trim());
  const url = hasToken
    ? `${GITHUB_API}/user/repos?sort=pushed&direction=desc&per_page=100&affiliation=owner,collaborator,organization_member`
    : `${GITHUB_API}/users/${DEFAULT_USERNAME}/repos?sort=pushed&direction=desc&per_page=100`;

  const repos = await ghFetchJson(url);
  const seenFullNames = new Set(repos.map((r) => normalizeRepoKey(r.full_name)));

  // Also fetch any explicitly pinned include repos that weren't in the top 100 list
  for (const entry of repoPolicy?.included_repos || []) {
    const norm = normalizeRepoKey(entry);
    if (!norm) continue;
    const full = norm.includes("/") ? norm : `${DEFAULT_USERNAME.toLowerCase()}/${norm}`;
    if (seenFullNames.has(full)) continue;
    try {
      const extra = await ghFetchJson(`${GITHUB_API}/repos/${full}`);
      if (extra?.full_name) {
        repos.push(extra);
        seenFullNames.add(normalizeRepoKey(extra.full_name));
      }
    } catch (err) {
      console.warn(`Pinned include repo ${full} could not be fetched: ${err.message}`);
    }
  }

  const kept = [];
  let excludedCount = 0;
  for (const repo of repos) {
    const decision = evaluateRepoWithPolicy(repo, repoPolicy);
    if (decision.included) {
      kept.push(repo);
    } else {
      excludedCount += 1;
    }
  }

  console.log(
    `[commit-stories] Repo policy (${repoPolicy?.mode || "exclude_selected"}): ${kept.length} included, ${excludedCount} excluded (out of ${repos.length} discovered).`
  );
  return kept;
}

async function fetchNewCommits(sinceIso, knownShasSet, repoPolicy) {
  const repos = await fetchAccountRepos(repoPolicy);
  const sinceMs = new Date(sinceIso).getTime();
  const candidates = [];
  const skippedRaw = [];

  for (const repo of repos) {
    if (!repo.pushed_at || new Date(repo.pushed_at).getTime() < sinceMs) continue;

    let commits = [];
    try {
      commits = await ghFetchJson(
        `${GITHUB_API}/repos/${repo.full_name}/commits?since=${encodeURIComponent(sinceIso)}&per_page=20`
      );
    } catch (err) {
      console.warn(`Skipping repo ${repo.full_name}: ${err.message}`);
      continue;
    }

    for (const c of commits) {
      if (!c?.sha || knownShasSet.has(c.sha)) continue;

      const message = c.commit?.message || "";
      const authorName = c.commit?.author?.name || c.author?.login || "";
      const committedAt = c.commit?.author?.date || c.commit?.committer?.date || new Date().toISOString();

      // Deterministic noise filter
      const isMerge = Array.isArray(c.parents) && c.parents.length > 1;
      const isBot = BOT_RE.test(authorName);
      const hasSkipTag = /\[skip-story\]/i.test(message);

      if (isMerge || isBot || hasSkipTag) {
        skippedRaw.push({
          sha: c.sha,
          repo_full_name: repo.full_name,
          is_private: Boolean(repo.private),
          branch: repo.default_branch || null,
          message,
          files_changed: 0,
          additions: 0,
          deletions: 0,
          committed_at: committedAt,
          status: "skipped",
        });
        continue;
      }

      // Fetch commit detail for file stats & patch
      let detail;
      try {
        detail = await ghFetchJson(`${GITHUB_API}/repos/${repo.full_name}/commits/${c.sha}`);
      } catch (err) {
        console.warn(`Failed to load commit ${c.sha.slice(0, 7)}: ${err.message}`);
        continue;
      }

      const meaningfulFiles = (detail.files || []).filter(
        (f) => f.filename && !LOCKFILE_RE.test(f.filename) && !BINARY_OR_GENERATED_RE.test(f.filename)
      );
      const additions = meaningfulFiles.reduce((acc, f) => acc + (f.additions || 0), 0);
      const deletions = meaningfulFiles.reduce((acc, f) => acc + (f.deletions || 0), 0);

      if (meaningfulFiles.length === 0 || additions + deletions < MIN_CHANGED_LINES) {
        skippedRaw.push({
          sha: c.sha,
          repo_full_name: repo.full_name,
          is_private: Boolean(repo.private),
          branch: repo.default_branch || null,
          message,
          files_changed: meaningfulFiles.length,
          additions,
          deletions,
          committed_at: committedAt,
          status: "skipped",
        });
        continue;
      }

      candidates.push({
        sha: c.sha,
        htmlUrl: detail.html_url || c.html_url || null,
        repoName: repo.name,
        repoFullName: repo.full_name,
        repoLanguage: repo.language || null,
        repoDescription: repo.description || null,
        isPrivate: Boolean(repo.private),
        branch: repo.default_branch || null,
        message,
        committedAt,
        additions,
        deletions,
        files: meaningfulFiles.map((f) => ({
          filename: f.filename,
          status: f.status,
          additions: f.additions || 0,
          deletions: f.deletions || 0,
          patch: (f.patch || "").slice(0, 900),
        })),
      });
    }
  }

  return { candidates, skippedRaw };
}

/**
 * Coalesces commits from the same repo within SESSION_WINDOW_HOURS into Work Sessions.
 */
function coalesceIntoSessions(commits) {
  const byRepo = new Map();
  for (const c of commits) {
    const list = byRepo.get(c.repoFullName) || [];
    list.push(c);
    byRepo.set(c.repoFullName, list);
  }

  const windowMs = SESSION_WINDOW_HOURS * 60 * 60 * 1000;
  const sessions = [];

  for (const [repoFullName, repoCommits] of byRepo.entries()) {
    repoCommits.sort((a, b) => new Date(a.committedAt).getTime() - new Date(b.committedAt).getTime());

    let current = null;
    for (const c of repoCommits) {
      const ts = new Date(c.committedAt).getTime();
      if (!current || ts - current.lastTs > windowMs) {
        if (current) sessions.push(current);
        current = {
          repoFullName,
          repoName: c.repoName,
          repoLanguage: c.repoLanguage,
          repoDescription: c.repoDescription,
          isPrivate: c.isPrivate,
          commits: [c],
          firstTs: ts,
          lastTs: ts,
        };
      } else {
        current.commits.push(c);
        current.lastTs = ts;
      }
    }
    if (current) sessions.push(current);
  }

  // Process newest sessions first, then sort chronologically for story progression
  sessions.sort((a, b) => b.lastTs - a.lastTs);

  return sessions.map((s) => {
    const shas = s.commits.map((c) => c.sha).sort();
    const sessionKey = createHash("sha256")
      .update(`${s.repoFullName}:${shas.join(",")}`)
      .digest("hex")
      .slice(0, 24);
    const additions = s.commits.reduce((acc, c) => acc + c.additions, 0);
    const deletions = s.commits.reduce((acc, c) => acc + c.deletions, 0);
    const uniqueFiles = new Set(s.commits.flatMap((c) => c.files.map((f) => f.filename)));
    const latestCommit = s.commits[s.commits.length - 1];

    return {
      ...s,
      sessionKey,
      shas,
      committedAt: latestCommit.committedAt,
      commitUrl: s.isPrivate ? null : latestCommit.htmlUrl,
      diffStats: {
        files: uniqueFiles.size,
        additions,
        deletions,
        languages: s.repoLanguage ? [s.repoLanguage] : [],
      },
    };
  });
}

// ============================================================================
// 3. Diff Analyst (DeepSeek preferred, OpenAI fallback — OpenAI-compatible API)
// ============================================================================

const repoReadmeCache = new Map();

async function fetchRepoReadmeExcerpt(repoFullName, isPrivate) {
  if (isPrivate) return null;
  if (repoReadmeCache.has(repoFullName)) return repoReadmeCache.get(repoFullName);
  try {
    const rawHeaders = { ...getGithubHeaders(), Accept: "application/vnd.github.raw+json" };
    const [productRes, readmeRes] = await Promise.all([
      fetch(`${GITHUB_API}/repos/${repoFullName}/contents/PRODUCT.md`, { headers: rawHeaders }),
      fetch(`${GITHUB_API}/repos/${repoFullName}/readme`, { headers: rawHeaders }),
    ]);
    const productText = productRes.ok ? (await productRes.text()).replace(/\r\n/g, "\n").trim().slice(0, 1400) : null;
    const readmeText = readmeRes.ok ? (await readmeRes.text()).replace(/\r\n/g, "\n").trim().slice(0, 1400) : null;
    const combined = [
      productText ? `PRODUCT.md:\n${productText}` : null,
      readmeText ? `README.md:\n${readmeText}` : null,
    ].filter(Boolean).join("\n\n") || null;
    repoReadmeCache.set(repoFullName, combined);
    return combined;
  } catch {
    repoReadmeCache.set(repoFullName, null);
    return null;
  }
}

async function analyzeSessionWithLLM(session) {
  const apiKey = USE_DEEPSEEK
    ? process.env.DEEPSEEK_API_KEY?.trim()
    : process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "Neither DEEPSEEK_API_KEY nor OPENAI_API_KEY is set for Diff Analyst."
    );
  }

  const readmeExcerpt = await fetchRepoReadmeExcerpt(session.repoFullName, session.isPrivate);

  const commitSummary = session.commits
    .map((c) => {
      const filesText = c.files
        .slice(0, 6)
        .map((f) => `  - ${f.filename} (${f.status}, +${f.additions}/-${f.deletions})\n${f.patch}`)
        .join("\n");
      return `Commit ${c.sha.slice(0, 7)}: ${c.message.split("\n")[0]}\n${filesText}`;
    })
    .join("\n\n")
    .slice(0, 7500);

  const privacyRule = session.isPrivate
    ? "CRITICAL PRIVACY RULE: This repository is PRIVATE. Do NOT include the real repository name, client/company names, internal URLs, API keys, or proprietary identifiers in ANY field. Set display_repo to a generic domain label like 'Private Backend', 'Private AI Engine', or 'Private Mobile App', and describe only the engineering pattern."
    : `Repository is public (${session.repoName}). You may set display_repo to "${session.repoName}". Ground the title and explanation in the real project context from the README/description.`;

  const systemPrompt = `You are a bilingual (English + Arabic) editorial storyteller turning an engineer's GitHub commits into crisp, magazine-quality entries for "Clippings" (قصاصات — Build Journal).
Analyze the repository context and commit session diff, then return strict JSON with these exact keys:
{
  "significance": 1-5 integer (1=trivial/formatting, 2=minor tweak, 3=solid feature/fix, 4=major subsystem/refactor, 5=milestone architecture),
  "display_repo": "short repo name or redacted domain label",
  "project_name": "clean human English project name from PRODUCT.md/README (use 'EMAD Defense Systems' for c4isr-systems, 'Dawha Genealogy Platform' for dawha, 'Wahb App' for feed-lab or any Wahb-related repo)",
  "project_name_ar": "اسم المشروع النظيف بالعربية (استخدم: 'أنظمة عماد الدفاعية' لـ c4isr-systems، 'منصة دوحة لعلوم الأنساب' لـ dawha، 'تطبيق وهب' لـ feed-lab أو أي مستودع مرتبط بوهب)",
  "project_tagline": "1 concise English line (max 78 chars) explaining what this project itself is for a first-time visitor",
  "project_tagline_ar": "سطر عربي واحد مختصر (بحد أقصى 82 حرفاً) يشرح للزائر لأول مرة ما هو هذا المشروع نفسه",
  "title": "editorial English headline (6–9 words, max 58 chars): [Concrete Capability] + [How it joins or elevates the product]",
  "highlights": ["3 short concrete English takeaways (4–8 words each) of what this update unlocks"],
  "highlights_ar": ["3 نقاط عربية قصيرة وملموسة (3–7 كلمات) تلخّص ما يضيفه التحديث للمستخدم"],
  "explanation": "exactly 2 concrete English sentences (35–55 words). Sentence 1: what was actually built and what a user/operator can now do. Sentence 2: what real problem this solves or workflow it unifies, ending in a tangible outcome. ZERO vague fluff, raw URL paths, internal component names, or PR jargon.",
  "title_ar": "عنوان عربي واضح ومباشر (5–9 كلمات، بحد أقصى 62 حرفاً) يعبّر عن الميزة الحقيقية بعربية أصلية طبيعية",
  "explanation_ar": "جملتان عربيتان واضحتان (35–55 كلمة) مكتوبتان بعربية أصلية سليمة لا مترجمة حرفياً عن الإنجليزية. الجملة الأولى: ما الذي بُني فعلياً وماذا يتيح للمستخدم. الجملة الثانية: ما المشكلة التي يحلّها أو كيف يوحّد العمل بنتيجة ملموسة. يُمنع تماماً الحشو والترجمة الحرفية مثل: التغذية/المستهلكين/واعٍ بالصلاحيات/بأجزاء متحركة أقل/لوحة أنظف/بسلاسة/بثقة/في تدفق متصل/تمت إضافة/يقوم بـ.",
  "category": "one of: architecture | feature | security | performance | ui | infra | ai",
  "visual_metaphor_prompt": "vivid visual scene description for an optional illustrated blueprint depicting this change with ZERO text",
  "hero_zone": "short domain zone name in the engineer's universe (e.g. 'Backend Core', 'Simulation', 'AI & Agents', 'Web & Craft', 'Data & Storage')",
  "hero_landmark": "1 short phrase describing the landmark or structure this change adds to the Hero world",
  "scene_spec": {
    "zone": "repo or domain cluster name (max 24 chars)",
    "nodes": [
      {
        "id": "short_snake_id",
        "archetype": "one of: paper_plane_fleet | mini_globe | parchment_atlas | compass_rose | radar_sweep | salvo_arcs | feed_cards | equalizer_bars | golden_arch | data_stream | ai_blossom | vault_lock | mobile_charm | clockwork_gears",
        "label": "concise 2-3 word object label (max 24 chars)",
        "role": "short visual meaning of this motif in the commit (max 65 chars)",
        "accent": "one of: amber | cream | teal | cyan | emerald | rose",
        "scale": 0.9 to 1.2
      }
    ],
    "flows": [
      {
        "from": "source_node_id",
        "to": "target_node_id",
        "label": "short flow label (max 20 chars)",
        "style": "one of: pulse | beam | orbit"
      }
    ]
  }
}

GOLD-STANDARD COPY REFERENCE (match this exact rhythm, clarity, and Arabic fluency for title/explanation/title_ar/explanation_ar):
- title: "3D Defense Simulation Engine Joins the Map Workbench"
- explanation: "A new standalone Go service simulates radar coverage, threats, and shrapnel in 3D, while the map workbench lets operators place assets and launch replays directly from the atlas. This ties tactical simulation to real geography, so scenarios can be configured on the map and their 3D outcomes inspected in one place."
- title_ar: "محرك محاكاة دفاعية ثلاثي الأبعاد ينضم إلى مساحة عمل الخريطة"
- explanation_ar: "أُضيفت خدمة مستقلة مكتوبة بلغة Go تحاكي تغطية الرادار والتهديدات والشظايا في بيئة 3D، مع واجهة تشغيل مبنية على الخريطة تتيح للمشغّلين نشر الأصول وإطلاق عمليات الإعادة. يربط هذا المحاكاة التكتيكية بالجغرافيا الفعلية، فيصبح بإمكان المستخدم إعداد السيناريوهات على الخريطة واستعراض نتائجها ثلاثية الأبعاد في مكان واحد."

Pick 2 to 3 distinct, immediately recognizable motifs for scene_spec (first node = hero centerpiece, remaining 1-2 = playful companions) and 1 to 3 gentle flows connecting them.
${privacyRule}`;

  const repoContextText = [
    session.repoDescription ? `Repo Description: ${session.repoDescription}` : null,
    readmeExcerpt ? `Repo README Excerpt:\n${readmeExcerpt}` : null,
  ]
    .filter(Boolean)
    .join("\n\n");

  const res = await fetch(`${TEXT_API_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: TEXT_MODEL,
      response_format: { type: "json_object" },
      temperature: 0.4,
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `${repoContextText ? `${repoContextText}\n\n` : ""}Language: ${session.repoLanguage || "Unknown"}\nFiles: ${session.diffStats.files} (+${session.diffStats.additions}/-${session.diffStats.deletions})\n\n${commitSummary}`,
        },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`${TEXT_PROVIDER} Chat API failed (${res.status}): ${errText.slice(0, 300)}`);
  }

  const data = await res.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("Empty response from Diff Analyst LLM.");
  return JSON.parse(content);
}

// ============================================================================
// 4. Multi-Provider Illustrator (Gemini | Together | Pollinations | OpenAI)
// ============================================================================

let ACTIVE_IMAGE_BACKEND = { provider: "pollinations", model: POLLINATIONS_MODEL };

async function loadImageBuffer(urlOrPath) {
  if (!urlOrPath) return null;
  try {
    if (/^https?:\/\//i.test(urlOrPath)) {
      const res = await fetch(urlOrPath);
      if (!res.ok) return null;
      return Buffer.from(await res.arrayBuffer());
    }
    const localPath = path.join(process.cwd(), "public", urlOrPath.replace(/^\/+/, ""));
    return await readFile(localPath);
  } catch {
    return null;
  }
}

async function decodeOpenAIImageResponse(res, label = "OpenAI") {
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`${label} Images API failed (${res.status}): ${errText.slice(0, 350)}`);
  }
  const data = await res.json();
  const item = data.data?.[0];
  if (item?.b64_json) {
    return Buffer.from(item.b64_json, "base64");
  }
  if (item?.url) {
    const imgRes = await fetch(item.url);
    if (!imgRes.ok) throw new Error(`Failed to fetch generated image URL (${imgRes.status})`);
    return Buffer.from(await imgRes.arrayBuffer());
  }
  throw new Error(`${label} Images API returned neither b64_json nor url.`);
}

async function generateWithGemini(prompt, referenceBuffers = []) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set.");

  const parts = [];
  for (const buf of referenceBuffers.filter(Boolean)) {
    parts.push({
      inlineData: {
        mimeType: "image/png",
        data: buf.toString("base64"),
      },
    });
  }
  parts.push({ text: prompt });

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(ACTIVE_IMAGE_BACKEND.model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        responseModalities: ["IMAGE"],
        imageConfig: {
          aspectRatio: "16:9",
        },
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Gemini Image API failed (${res.status}): ${errText.slice(0, 350)}`);
  }

  const data = await res.json();
  const candidates = data.candidates || [];
  for (const cand of candidates) {
    for (const part of cand.content?.parts || []) {
      const inline = part.inlineData || part.inline_data;
      if (inline?.data) {
        return Buffer.from(inline.data, "base64");
      }
    }
  }
  throw new Error("Gemini Image API returned no image bytes.");
}

async function generateWithTogether(prompt) {
  const apiKey = process.env.TOGETHER_API_KEY?.trim();
  if (!apiKey) throw new Error("TOGETHER_API_KEY is not set.");

  const res = await fetch("https://api.together.xyz/v1/images/generations", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: ACTIVE_IMAGE_BACKEND.model,
      prompt,
      width: 1344,
      height: 896,
      steps: 4,
      n: 1,
      response_format: "b64_json",
    }),
  });
  return decodeOpenAIImageResponse(res, "Together");
}

async function generateWithCloudflare(prompt) {
  const accountId = process.env.CF_ACCOUNT_ID?.trim() || process.env.R2_ACCOUNT_ID?.trim();
  const token = process.env.CF_AI_TOKEN?.trim();
  if (!accountId || !token) {
    throw new Error("CF_ACCOUNT_ID and CF_AI_TOKEN must be set for Cloudflare Workers AI.");
  }

  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${ACTIVE_IMAGE_BACKEND.model}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      prompt: prompt.slice(0, 2000),
      steps: 4,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Cloudflare Workers AI failed (${res.status}): ${errText.slice(0, 350)}`);
  }

  const contentType = res.headers.get("content-type") || "";
  if (contentType.startsWith("image/")) {
    return Buffer.from(await res.arrayBuffer());
  }

  const data = await res.json();
  const b64 = data?.result?.image;
  if (b64) {
    return Buffer.from(b64, "base64");
  }
  throw new Error("Cloudflare Workers AI returned no image data.");
}

async function generateWithPollinations(prompt) {
  const seed = Math.floor(Math.random() * 1_000_000);
  const trimmed = prompt.slice(0, 1400);
  const apiKey = process.env.POLLINATIONS_API_KEY?.trim();
  const url = `https://gen.pollinations.ai/image/${encodeURIComponent(trimmed)}?width=1344&height=896&model=${encodeURIComponent(ACTIVE_IMAGE_BACKEND.model)}&seed=${seed}&nologo=true`;
  const headers = {};
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  const res = await fetch(url, { headers, redirect: "follow" });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Pollinations API failed (${res.status}): ${errText.slice(0, 200)}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

async function generateImage(prompt, size = "1536x1024") {
  if (ACTIVE_IMAGE_BACKEND.provider === "cloudflare") {
    return generateWithCloudflare(prompt);
  }
  if (ACTIVE_IMAGE_BACKEND.provider === "gemini") {
    return generateWithGemini(prompt, []);
  }
  if (ACTIVE_IMAGE_BACKEND.provider === "together") {
    return generateWithTogether(prompt);
  }
  if (ACTIVE_IMAGE_BACKEND.provider === "pollinations") {
    return generateWithPollinations(prompt);
  }

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) throw new Error("OPENAI_API_KEY is not set.");

  const res = await fetch(`${OPENAI_API}/images/generations`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: ACTIVE_IMAGE_BACKEND.model,
      prompt,
      size,
      quality: "high",
    }),
  });

  return decodeOpenAIImageResponse(res, "OpenAI");
}

async function editImageWithReferences(prompt, referenceBuffers, size = "1536x1024") {
  const validRefs = referenceBuffers.filter(Boolean);
  if (validRefs.length === 0) {
    return generateImage(prompt, size);
  }

  if (ACTIVE_IMAGE_BACKEND.provider === "gemini") {
    return generateWithGemini(prompt, validRefs);
  }
  if (
    ACTIVE_IMAGE_BACKEND.provider === "cloudflare" ||
    ACTIVE_IMAGE_BACKEND.provider === "together" ||
    ACTIVE_IMAGE_BACKEND.provider === "pollinations"
  ) {
    return generateImage(prompt, size);
  }

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) throw new Error("OPENAI_API_KEY is not set.");

  const form = new FormData();
  form.append("model", ACTIVE_IMAGE_BACKEND.model);
  form.append("prompt", prompt);
  form.append("size", size);
  form.append("quality", "high");

  validRefs.forEach((buf, idx) => {
    const blob = new Blob([new Uint8Array(buf)], { type: "image/png" });
    form.append("image[]", blob, `ref_${idx}.png`);
  });

  const res = await fetch(`${OPENAI_API}/images/edits`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.warn(`images/edits failed (${res.status}), falling back to images/generations: ${errText.slice(0, 200)}`);
    return generateImage(prompt, size);
  }

  return decodeOpenAIImageResponse(res, "OpenAI");
}

// ============================================================================
// 5. Storage Adapter (Cloudflare R2 via SigV4 or Local public/generated/stories/)
// ============================================================================

function getR2Config() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET?.trim();
  const publicUrl = process.env.R2_PUBLIC_URL?.trim();
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicUrl) return null;
  return { accountId, accessKeyId, secretAccessKey, bucket, publicUrl: publicUrl.replace(/\/+$/, "") };
}

function sha256Hex(data) {
  return createHash("sha256").update(data).digest("hex");
}

function hmacSha256(key, data) {
  return createHmac("sha256", key).update(data).digest();
}

async function storeImage(key, buffer) {
  const r2 = getR2Config();
  const cleanKey = key.replace(/^\/+/, "");

  if (r2) {
    const host = `${r2.accountId}.r2.cloudflarestorage.com`;
    const encodedKey = cleanKey.split("/").map(encodeURIComponent).join("/");
    const canonicalUri = `/${encodeURIComponent(r2.bucket)}/${encodedKey}`;
    const endpoint = `https://${host}${canonicalUri}`;

    const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, "");
    const dateStamp = amzDate.slice(0, 8);
    const payloadHash = sha256Hex(buffer);
    const contentType = "image/png";

    const canonicalHeaders =
      `content-type:${contentType}\n` +
      `host:${host}\n` +
      `x-amz-content-sha256:${payloadHash}\n` +
      `x-amz-date:${amzDate}\n`;
    const signedHeaders = "content-type;host;x-amz-content-sha256;x-amz-date";

    const canonicalRequest = ["PUT", canonicalUri, "", canonicalHeaders, signedHeaders, payloadHash].join("\n");
    const scope = `${dateStamp}/auto/s3/aws4_request`;
    const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256Hex(canonicalRequest)].join("\n");

    const kDate = hmacSha256(`AWS4${r2.secretAccessKey}`, dateStamp);
    const kRegion = hmacSha256(kDate, "auto");
    const kService = hmacSha256(kRegion, "s3");
    const kSigning = hmacSha256(kService, "aws4_request");
    const signature = createHmac("sha256", kSigning).update(stringToSign).digest("hex");

    const res = await fetch(endpoint, {
      method: "PUT",
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "x-amz-content-sha256": payloadHash,
        "x-amz-date": amzDate,
        Authorization: `AWS4-HMAC-SHA256 Credential=${r2.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
      },
      body: new Uint8Array(buffer),
    });

    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(`R2 PUT failed (${res.status}): ${txt.slice(0, 240)}`);
    }
    return { url: `${r2.publicUrl}/${cleanKey}`, backend: "r2" };
  }

  const relativePath = path.join("generated", "stories", cleanKey);
  const fullPath = path.join(process.cwd(), "public", relativePath);
  await mkdir(path.dirname(fullPath), { recursive: true });
  await writeFile(fullPath, buffer);
  return { url: `/${relativePath.split(path.sep).join("/")}`, backend: "local" };
}

// ============================================================================
// 6. Main Orchestrator
// ============================================================================

async function backfill3dScenes() {
  const databaseUrl =
    process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is required for --backfill-3d.");

  const { default: postgres } = await import("postgres");
  const sql = postgres(databaseUrl, { prepare: false, max: 1 });
  try {
    const rows = await sql`
      SELECT id::text, repo_name, is_private, title, explanation, category, diff_stats
      FROM commit_stories
      WHERE scene_spec IS NULL
      ORDER BY committed_at ASC
    `;
    if (rows.length === 0) {
      console.log("[commit-stories] All existing stories already have 3D scene_spec.");
      return;
    }
    console.log(`[commit-stories] Backfilling 3D scene_spec for ${rows.length} existing story(s) via ${TEXT_PROVIDER}...`);
    for (const row of rows) {
      const apiKey = USE_DEEPSEEK ? process.env.DEEPSEEK_API_KEY?.trim() : process.env.OPENAI_API_KEY?.trim();
      if (!apiKey) throw new Error("DEEPSEEK_API_KEY or OPENAI_API_KEY is required.");
      const res = await fetch(`${TEXT_API_BASE}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: TEXT_MODEL,
          response_format: { type: "json_object" },
          temperature: 0.3,
          messages: [
            {
              role: "system",
              content:
                "Return strict JSON with a single key `scene_spec`: { zone, nodes: [{ id, archetype (paper_plane_fleet|mini_globe|parchment_atlas|compass_rose|radar_sweep|salvo_arcs|feed_cards|equalizer_bars|golden_arch|data_stream|ai_blossom|vault_lock|mobile_charm|clockwork_gears), label (max 24 chars), role (max 65 chars), accent (amber|cream|teal|cyan|emerald|rose), scale (0.9..1.2) }], flows: [{ from, to, label (max 20 chars), style (pulse|beam|orbit) }] }. Pick 2 to 3 distinct miniature motifs (first = hero centerpiece, rest = companions) that visually represent what the commit actually contains, plus 1 to 3 flows.",
            },
            {
              role: "user",
              content: `Repo: ${row.repo_name}\nCategory: ${row.category}\nTitle: ${row.title}\nExplanation: ${row.explanation}`,
            },
          ],
        }),
      });
      if (!res.ok) throw new Error(`${TEXT_PROVIDER} backfill failed (${res.status})`);
      const data = await res.json();
      const parsed = JSON.parse(data.choices?.[0]?.message?.content || "{}");
      if (parsed?.scene_spec) {
        await sql`
          UPDATE commit_stories
          SET scene_spec = ${JSON.stringify(parsed.scene_spec)}::jsonb
          WHERE id = ${row.id}::uuid
        `;
        console.log(`  ↳ Backfilled 3D scene for: ${row.title}`);
      }
    }
    console.log("[commit-stories] Backfill complete.");
  } finally {
    await sql.end({ timeout: 5 });
  }
}

async function backfillStoryImages(regenerateAll = false) {
  const databaseUrl =
    process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is required for --backfill-images / --regenerate-images.");

  const { default: postgres } = await import("postgres");
  const sql = postgres(databaseUrl, { prepare: false, max: 1 });
  try {
    const allRows = await sql`
      SELECT id::text, session_key, repo_name, title, explanation, category, visual_prompt, hero_landmark, image_url, committed_at::text
      FROM commit_stories
      ORDER BY committed_at ASC
    `;
    if (allRows.length === 0) {
      console.log("[commit-stories] No stories in database yet.");
      return;
    }

    const targetRows = regenerateAll ? allRows : allRows.filter((r) => !r.image_url);
    console.log(
      `[commit-stories] ${regenerateAll ? "Regenerating" : "Backfilling"} illustrations for ${targetRows.length} story(s) using ${ACTIVE_IMAGE_BACKEND.model} [${ACTIVE_IMAGE_BACKEND.provider}]...`
    );

    let anchorBuffer = regenerateAll
      ? null
      : await loadImageBuffer(allRows.find((r) => Boolean(r.image_url))?.image_url || null);

    for (const row of targetRows) {
      const sceneDesc = row.visual_prompt || `${row.title}: ${row.explanation}`;
      const drawingPrompt = `${STYLE_BIBLE}\n\nScene to illustrate (for ${row.repo_name} — ${row.title}): ${sceneDesc}`;
      console.log(`  ↳ Illustrating: "${row.title}"...`);

      const imgBuffer = anchorBuffer
        ? await editImageWithReferences(
            `Match the exact warm editorial diorama style, sunlit #0B7A75 teal backdrop, #40E0D0 turquoise glow, cream/honey palette, and soft brush texture of the reference image, while illustrating a completely new miniature scene with ZERO text: ${drawingPrompt}`,
            [anchorBuffer],
            "1536x1024"
          )
        : await generateImage(drawingPrompt, "1536x1024");

      if (!anchorBuffer) anchorBuffer = imgBuffer;
      const datePrefix = (row.committed_at || new Date().toISOString()).slice(0, 10);
      const stored = await storeImage(`commits/${datePrefix}-${row.session_key}.png`, imgBuffer);
      await sql`
        UPDATE commit_stories
        SET image_url = ${stored.url}, render_mode = 'image'
        WHERE id = ${row.id}::uuid
      `;
      console.log(`    ✓ Saved (${stored.backend}): ${stored.url}`);
    }

    // Generate a fresh cohesive Hero World Mural combining all chapters
    const [latestHeroRow] = await sql`
      SELECT version::int FROM hero_snapshots ORDER BY version DESC LIMIT 1
    `;
    const nextVersion = (latestHeroRow?.version || 0) + 1;
    const landmarks = allRows.map((r, i) => `${i + 1}. [${r.repo_name}] ${r.hero_landmark || r.title}`).join("\n");
    const heroPrompt = `${STYLE_BIBLE}\n\nCreate a grand, joyful panoramic isometric diorama representing Saleh's evolving software craft ("SalehSpace") floating on a seamless #0B7A75 sunlit teal backdrop. Connect charming miniature sunlit islands with glowing #40E0D0 turquoise streams and warm #FFB703 golden bridges, weaving together all of these real creations:\n${landmarks}\nKeep generous clean #0B7A75 teal margin around all edges so it blends seamlessly into the page, with ZERO text or labels.`;

    console.log(`[commit-stories] Generating cohesive Hero Mural v${nextVersion}...`);
    const heroBuffer = anchorBuffer
      ? await editImageWithReferences(heroPrompt, [anchorBuffer], "1536x1024")
      : await generateImage(heroPrompt, "1536x1024");

    const storedHero = await storeImage(`heroes/hero-v${nextVersion}-keyframe.png`, heroBuffer);
    const ledger = {
      theme: "SalehSpace Sunlit Craft",
      zones: [...new Set(allRows.map((r) => r.repo_name))],
      landmarks: allRows.map((r) => ({
        zone: r.repo_name,
        element: r.hero_landmark || r.title,
        story_title: r.title,
        category: r.category,
        added_at: r.committed_at,
      })),
      summary: `${allRows.length} illustrated engineering chapters.`,
    };
    await sql`
      INSERT INTO hero_snapshots (version, frame_type, image_url, world_state_ledger, story_count, latest_story_id)
      VALUES (
        ${nextVersion}, 'keyframe', ${storedHero.url},
        ${JSON.stringify(ledger)}::jsonb, ${allRows.length}, ${allRows[allRows.length - 1].id}::uuid
      )
    `;
    console.log(`  ✓ Saved Hero v${nextVersion} (${storedHero.backend}): ${storedHero.url}`);
  } finally {
    await sql.end({ timeout: 5 });
  }
}

async function generatePanoramicHeroOnly() {
  const databaseUrl =
    process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is required for --hero-only.");

  const { default: postgres } = await import("postgres");
  const sql = postgres(databaseUrl, { prepare: false, max: 1 });
  try {
    const allRows = await sql`
      SELECT id::text, repo_name, title, category, hero_landmark, committed_at::text
      FROM commit_stories
      ORDER BY committed_at ASC
    `;
    const [latestHeroRow] = await sql`
      SELECT version::int FROM hero_snapshots ORDER BY version DESC LIMIT 1
    `;
    const nextVersion = (latestHeroRow?.version || 0) + 1;

    const heroPrompt = `${STYLE_BIBLE}

Scene: A vibrant, wide 16:9 panoramic hand-drawn landscape weaving together an engineer's recent creations into one optimistic, sunlit world:
- On the left: sunlit Arabian desert dunes, historic Najdi mud-brick watchtowers, palm oases, and tiny heritage caravan trails under an ornate finely inked brass compass rose in the upper-left sky.
- In the center-left: a sleek sunlit glass-and-limestone transit concourse with a golden arch where four turquoise-and-terracotta tracks merge smoothly into one sleek express bridge crossing a sparkling turquoise bay.
- On a sunny coastal hill in the upper center-right: bright modern aerospace observatory domes sweeping translucent #40E0D0 turquoise light fans into the sky, while sleek airplanes glide along curved dotted golden flight routes with tiny golden starbursts among cheerful sunlit clouds.
- On the right: a warm, sunlit arched studio terrace overlooking the bay where people work at wooden cartography drafting tables with topographic maps, curated story cards along the balcony rail, potted olive trees, and a sleek tuning console sending graceful golden wave ribbons into the air.`;

    console.log(`[commit-stories] Generating Panoramic Ligne-Claire Hero Mural v${nextVersion} via ${ACTIVE_IMAGE_BACKEND.model} [${ACTIVE_IMAGE_BACKEND.provider}]...`);
    const heroBuffer = await generateImage(heroPrompt, "1536x1024");
    const storedHero = await storeImage(`heroes/hero-v${nextVersion}-keyframe.png`, heroBuffer);

    const ledger = {
      theme: "SalehSpace Living Ligne-Claire World",
      zones: [...new Set(allRows.map((r) => r.repo_name))],
      landmarks: allRows.map((r) => ({
        zone: r.repo_name,
        element: r.hero_landmark || r.title,
        story_title: r.title,
        category: r.category,
        added_at: r.committed_at,
      })),
      summary: `${allRows.length} chapters woven into one panoramic sunlit world.`,
    };
    await sql`
      INSERT INTO hero_snapshots (version, frame_type, image_url, world_state_ledger, story_count, latest_story_id)
      VALUES (
        ${nextVersion}, 'keyframe', ${storedHero.url},
        ${JSON.stringify(ledger)}::jsonb, ${allRows.length}, ${allRows[allRows.length - 1]?.id ?? null}::uuid
      )
    `;
    console.log(`  ✓ Saved Panoramic Hero v${nextVersion} (${storedHero.backend}): ${storedHero.url}`);
  } finally {
    await sql.end({ timeout: 5 });
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const nowIso = new Date().toISOString();
  const renderMode = resolveRenderMode(args.renderMode);
  const shouldGenerateImages = renderMode === "image" || renderMode === "hybrid";
  ACTIVE_IMAGE_BACKEND = resolveImageBackend(args.imageProvider);

  if (args.backfill3d) {
    await backfill3dScenes();
    return;
  }
  if (args.heroOnly) {
    await generatePanoramicHeroOnly();
    return;
  }
  if (args.backfillImages || args.regenerateImages) {
    await backfillStoryImages(args.regenerateImages);
    return;
  }

  console.log(
    `[commit-stories] Starting sync (user=${DEFAULT_USERNAME}, private=${INCLUDE_PRIVATE}, mode=${renderMode}, dryRun=${args.dryRun}, textModel=${TEXT_MODEL} [${TEXT_PROVIDER}]${shouldGenerateImages ? `, imageModel=${ACTIVE_IMAGE_BACKEND.model} [${ACTIVE_IMAGE_BACKEND.provider}]` : ""})`
  );

  const syncContext = await loadSyncContext(args);
  const knownShasSet = new Set(syncContext.knownShas || []);

  let sinceIso;
  if (args.sinceDays && Number.isFinite(args.sinceDays)) {
    sinceIso = new Date(Date.now() - args.sinceDays * 86_400_000).toISOString();
  } else if (syncContext.lastSyncedAt) {
    // Rewind 1 hour to safely catch boundary pushes; deduped by knownShasSet
    sinceIso = new Date(new Date(syncContext.lastSyncedAt).getTime() - 3_600_000).toISOString();
  } else {
    sinceIso = new Date(Date.now() - 14 * 86_400_000).toISOString();
  }

  console.log(`[commit-stories] Polling GitHub commits since ${sinceIso}...`);
  const { candidates, skippedRaw } = await fetchNewCommits(sinceIso, knownShasSet, syncContext.repoPolicy || null);
  const sessions = coalesceIntoSessions(candidates);

  console.log(
    `[commit-stories] Found ${candidates.length} meaningful commits (${skippedRaw.length} filtered) → coalesced into ${sessions.length} work sessions.`
  );

  if (args.dryRun) {
    for (const s of sessions.slice(0, args.maxStories)) {
      console.log(
        `  • [${s.isPrivate ? "PRIVATE" : s.repoName}] ${s.commits.length} commit(s), +${s.diffStats.additions}/-${s.diffStats.deletions} (${s.committedAt})`
      );
      for (const c of s.commits) {
        console.log(`      - ${c.sha.slice(0, 7)} ${c.message.split("\n")[0]}`);
      }
    }
    console.log("[commit-stories] Dry run complete. Zero LLM/Image calls were made.");
    return;
  }

  const sessionsToProcess = sessions.slice(0, args.maxStories).reverse(); // chronological
  const generatedStories = [];
  const rawCommitsPayload = [...skippedRaw];
  const newlyGeneratedBuffers = [];
  let anchorBuffer = await loadImageBuffer(syncContext.styleAnchorUrl);

  for (const session of sessionsToProcess) {
    console.log(`[commit-stories] Analyzing session ${session.sessionKey} (${session.commits.length} commits)...`);
    const analysis = await analyzeSessionWithLLM(session);

    if ((analysis.significance || 0) < MIN_SIGNIFICANCE) {
      console.log(`  ↳ Skipped (significance ${analysis.significance} < ${MIN_SIGNIFICANCE}): ${analysis.title}`);
      for (const c of session.commits) {
        rawCommitsPayload.push({
          sha: c.sha,
          repo_full_name: c.repoFullName,
          is_private: c.isPrivate,
          branch: c.branch,
          message: c.message,
          files_changed: c.files.length,
          additions: c.additions,
          deletions: c.deletions,
          committed_at: c.committedAt,
          status: "skipped",
        });
      }
      continue;
    }

    let storedUrl = null;
    if (shouldGenerateImages) {
      const drawingPrompt = `${STYLE_BIBLE}\n\nScene to illustrate: ${analysis.visual_metaphor_prompt}`;
      console.log(`  ↳ Generating drawing with ${ACTIVE_IMAGE_BACKEND.model} [${ACTIVE_IMAGE_BACKEND.provider}]: "${analysis.title}"...`);

      const imgBuffer = anchorBuffer
        ? await editImageWithReferences(
            `Match the exact artistic style, teal/cream/amber color palette, and ink line weight of the reference image, while illustrating a completely new scene: ${drawingPrompt}`,
            [anchorBuffer],
            "1536x1024"
          )
        : await generateImage(drawingPrompt, "1536x1024");

      if (!anchorBuffer) anchorBuffer = imgBuffer;
      newlyGeneratedBuffers.push(imgBuffer);

      const datePrefix = session.committedAt.slice(0, 10);
      const stored = await storeImage(`commits/${datePrefix}-${session.sessionKey}.png`, imgBuffer);
      storedUrl = stored.url;
      console.log(`  ↳ Stored (${stored.backend}): ${stored.url}`);
    } else {
      console.log(`  ↳ Built 3D scene blueprint (${analysis.scene_spec?.nodes?.length || 0} nodes): "${analysis.title}"`);
    }

    generatedStories.push({
      session_key: session.sessionKey,
      repo_name: session.isPrivate ? analysis.display_repo || "Private Project" : session.repoName,
      is_private: session.isPrivate,
      commit_shas: session.shas,
      commit_url: session.isPrivate ? null : session.commitUrl,
      project_name: analysis.project_name || null,
      project_name_ar: analysis.project_name_ar || null,
      project_tagline: analysis.project_tagline || null,
      project_tagline_ar: analysis.project_tagline_ar || null,
      title: analysis.title,
      explanation: analysis.explanation,
      title_ar: analysis.title_ar || null,
      explanation_ar: analysis.explanation_ar || null,
      highlights: Array.isArray(analysis.highlights) ? analysis.highlights.slice(0, 3) : [],
      highlights_ar: Array.isArray(analysis.highlights_ar) ? analysis.highlights_ar.slice(0, 3) : [],
      category: analysis.category || "feature",
      significance: analysis.significance,
      diff_stats: session.diffStats,
      image_url: storedUrl,
      visual_prompt: analysis.visual_metaphor_prompt || analysis.title,
      scene_spec: analysis.scene_spec || null,
      render_mode: renderMode,
      hero_landmark: analysis.hero_landmark || analysis.title,
      hero_zone: analysis.hero_zone || "Engineering Core",
      committed_at: session.committedAt,
    });

    for (const c of session.commits) {
      rawCommitsPayload.push({
        sha: c.sha,
        repo_full_name: c.repoFullName,
        is_private: c.isPrivate,
        branch: c.branch,
        message: c.message,
        files_changed: c.files.length,
        additions: c.additions,
        deletions: c.deletions,
        committed_at: c.committedAt,
        status: "bundled",
        story_session_key: session.sessionKey,
      });
    }
  }

  // Decide whether to draft an updated Volume Mural (capacity-bound at 7 landmarks per Volume)
  let heroPayload = null;
  const VOLUME_MAX_LANDMARKS = Math.max(5, Number(process.env.VOLUME_MAX_LANDMARKS || "7"));
  const totalStoriesAfter = (syncContext.totalStories || 0) + generatedStories.length;
  const latestHero = syncContext.latestHero;
  const storiesSinceHero = totalStoriesAfter - (latestHero?.story_count || 0);
  const shouldUpdateHero =
    shouldGenerateImages &&
    ((generatedStories.length > 0 && (!latestHero || storiesSinceHero >= HERO_UPDATE_EVERY_N)) ||
      (args.forceHero && totalStoriesAfter > 0));

  if (shouldUpdateHero) {
    const nextVersion = (latestHero?.version || 0) + 1;
    const prevLedger = latestHero?.world_state_ledger || {
      theme: "SalehSpace Clippings",
      zones: [],
      landmarks: [],
      summary: "",
    };

    const newLandmarks = generatedStories.map((s) => ({
      zone: s.hero_zone,
      element: s.hero_landmark,
      story_title: s.title,
      category: s.category,
      added_at: s.committed_at,
    }));

    // Roll over to a fresh Volume keyframe once the current Volume reaches capacity (7 landmarks)
    const prevCount = (prevLedger.landmarks || []).length;
    const rolloverToNewVolume = !latestHero?.image_url || prevCount >= VOLUME_MAX_LANDMARKS;
    const frameType = rolloverToNewVolume ? "keyframe" : "delta";
    const activeLandmarks = rolloverToNewVolume
      ? newLandmarks.slice(-VOLUME_MAX_LANDMARKS)
      : [...(prevLedger.landmarks || []), ...newLandmarks].slice(-VOLUME_MAX_LANDMARKS);
    const mergedZones = [...new Set(activeLandmarks.map((l) => l.zone))];

    const monthLabel = new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" });
    const volumeLabel = `Vol. ${nextVersion} · ${monthLabel}`;

    const worldStateLedger = {
      theme: volumeLabel,
      zones: mergedZones,
      landmarks: activeLandmarks,
      summary: `${activeLandmarks.length} clippings in ${volumeLabel}.`,
    };

    console.log(`[commit-stories] Drafting Volume Mural v${nextVersion} (${frameType})...`);
    let heroBuffer;
    let usedPrompt = "";

    if (frameType === "keyframe") {
      const landmarkLines = activeLandmarks
        .map((l, idx) => `${idx + 1}. [${l.zone}] ${l.element}`)
        .join("\n");
      usedPrompt = `${STYLE_BIBLE}\n\nCreate a vibrant, wide 16:9 panoramic hand-drawn world weaving together these real creations naturally across distinct areas with generous breathing room:\n${landmarkLines}\nKeep the composition optimistic, lively, and richly detailed with strictly ZERO text.`;
      heroBuffer = await generateImage(usedPrompt, "1536x1024");
    } else {
      const prevHeroBuffer = await loadImageBuffer(latestHero.image_url);
      const deltaList = newLandmarks.map((l) => `- Add ${l.element} (${l.zone})`).join("\n");
      usedPrompt = `${STYLE_BIBLE}\n\nPreserve every existing landmark in this panoramic ligne-claire editorial illustration in its exact position and ink style. Organically weave in the following new creation(s) into open space without crowding:\n${deltaList}\nStrictly ZERO text.`;
      heroBuffer = await editImageWithReferences(usedPrompt, [prevHeroBuffer], "1536x1024");
    }

    const storedHero = await storeImage(`heroes/hero-v${nextVersion}-${frameType}.png`, heroBuffer);
    console.log(`  ↳ Stored Draft Volume v${nextVersion} (${storedHero.backend}): ${storedHero.url}`);

    heroPayload = {
      version: nextVersion,
      frame_type: frameType,
      image_url: storedHero.url,
      world_state_ledger: worldStateLedger,
      volume_label: volumeLabel,
      status: "draft",
      world_prompt: usedPrompt,
      story_count: totalStoriesAfter,
      latest_story_session_key: generatedStories[generatedStories.length - 1]?.session_key ?? null,
    };
  }

  if (generatedStories.length === 0 && rawCommitsPayload.length === 0 && !heroPayload) {
    console.log("[commit-stories] Nothing new to ingest.");
    return;
  }

  // Strip internal hero_zone helper field before posting
  const cleanStories = generatedStories.map(({ hero_zone: _z, ...rest }) => rest);

  const ingestResult = await submitIngestPayload(
    {
      raw_commits: rawCommitsPayload,
      stories: cleanStories,
      hero: heroPayload,
      last_synced_at: nowIso,
    },
    args
  );

  // Notify Saleh via Resend when a new Draft Volume Mural is ready for 1-click review
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const notifyEmail = process.env.CLIPPINGS_NOTIFY_EMAIL?.trim() || process.env.CONTACT_EMAIL?.trim();
  if (heroPayload && resendKey && notifyEmail) {
    const siteUrl = (process.env.SITE_URL || "https://salehspace.dev").replace(/\/+$/, "");
    try {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${resendKey}`,
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM_EMAIL?.trim() || "SalehSpace <onboarding@resend.dev>",
          to: [notifyEmail],
          subject: `New Clippings Draft Ready: ${heroPayload.volume_label}`,
          html: `<p>A new Clippings Volume mural (<strong>${heroPayload.volume_label}</strong>) is ready for review.</p><p><a href="${siteUrl}/admin/clippings">Open Clippings Beacon Studio →</a> to run Auto-Detect Beacons, nudge pins if needed, and click Publish Live.</p>`,
        }),
      });
      console.log(`  ↳ Sent draft review email to ${notifyEmail}`);
    } catch (err) {
      console.warn(`Warning: Resend notification failed (${err.message})`);
    }
  }

  console.log("[commit-stories] Sync finished:", JSON.stringify(ingestResult));
}

main().catch((error) => {
  console.error("[commit-stories] Fatal error:", error);
  process.exit(1);
});
