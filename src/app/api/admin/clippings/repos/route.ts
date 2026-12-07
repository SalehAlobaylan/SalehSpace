import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import {
  getRepoActivityStats,
  getRepoFetchPolicy,
  saveRepoFetchPolicy,
} from "@/lib/commitStories";
import {
  normalizeRepoKey,
  sanitizeRepoFetchPolicy,
  type RepoDiscoveryItem,
} from "@/lib/repoSources";

export const dynamic = "force-dynamic";

const GITHUB_API = "https://api.github.com";

interface RawGithubRepo {
  name: string;
  full_name: string;
  html_url?: string;
  description?: string | null;
  language?: string | null;
  private?: boolean;
  fork?: boolean;
  archived?: boolean;
  stargazers_count?: number;
  pushed_at?: string | null;
  default_branch?: string | null;
  topics?: string[];
}

function getGithubToken(): string {
  return (
    process.env.GH_ACCOUNT_TOKEN?.trim() ||
    process.env.GITHUB_TOKEN?.trim() ||
    ""
  );
}

async function discoverGithubRepos(username: string): Promise<{
  repos: RawGithubRepo[];
  hasToken: boolean;
  error: string | null;
}> {
  const token = getGithubToken();
  const hasToken = Boolean(token);
  const headers: HeadersInit = {
    Accept: "application/vnd.github+json",
    "User-Agent": "SalehSpace-ClippingsStudio/1.0",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const url = hasToken
    ? `${GITHUB_API}/user/repos?sort=pushed&direction=desc&per_page=100&affiliation=owner,collaborator,organization_member`
    : `${GITHUB_API}/users/${encodeURIComponent(username)}/repos?sort=pushed&direction=desc&per_page=100&type=owner`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const res = await fetch(url, {
        headers,
        signal: controller.signal,
        cache: "no-store",
      });
      if (!res.ok) {
        return {
          repos: [],
          hasToken,
          error: `GitHub API returned ${res.status}`,
        };
      }
      const data = (await res.json()) as RawGithubRepo[];
      return {
        repos: Array.isArray(data) ? data : [],
        hasToken,
        error: null,
      };
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    return {
      repos: [],
      hasToken,
      error: err instanceof Error ? err.message : "Failed to reach GitHub",
    };
  }
}

/**
 * GET /api/admin/clippings/repos
 * Returns the saved RepoFetchPolicy + merged GitHub & historical repo catalog.
 */
export async function GET(request: Request) {
  if (!(await isAdminAuthenticated(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const username = process.env.GITHUB_USERNAME?.trim() || "salehalobaylan";
    const [policy, stats, gh] = await Promise.all([
      getRepoFetchPolicy(),
      getRepoActivityStats(),
      discoverGithubRepos(username),
    ]);

    const statByShort = new Map(
      stats.map((s) => {
        const shortName = s.repo_key.includes("/")
          ? s.repo_key.split("/").pop() || s.repo_key
          : s.repo_key;
        return [shortName.toLowerCase(), s];
      })
    );

    const byKey = new Map<string, RepoDiscoveryItem>();

    // 1. Live GitHub repos
    for (const r of gh.repos) {
      const key = r.name.toLowerCase();
      const stat = statByShort.get(key);
      byKey.set(key, {
        name: r.name,
        full_name: r.full_name || `${username}/${r.name}`,
        html_url: r.html_url || `https://github.com/${r.full_name || `${username}/${r.name}`}`,
        description: r.description ?? null,
        language: r.language ?? null,
        is_private: Boolean(r.private),
        is_fork: Boolean(r.fork),
        is_archived: Boolean(r.archived),
        stargazers_count: r.stargazers_count ?? 0,
        pushed_at: r.pushed_at ?? null,
        default_branch: r.default_branch ?? null,
        topics: Array.isArray(r.topics) ? r.topics.slice(0, 6) : [],
        story_count: stat?.story_count ?? 0,
        raw_commit_count: stat?.raw_commit_count ?? 0,
        latest_story_at: stat?.latest_story_at ?? null,
        source: "github",
      });
    }

    // 2. Historical repos present in commit_stories or raw_commits but not in GitHub page
    for (const stat of stats) {
      const full = stat.repo_key.includes("/")
        ? stat.repo_key
        : `${username}/${stat.repo_key}`;
      const shortName = full.split("/").pop() || stat.repo_key;
      const key = shortName.toLowerCase();
      if (byKey.has(key)) continue;
      byKey.set(key, {
        name: shortName,
        full_name: full,
        html_url: stat.is_private ? null : `https://github.com/${full}`,
        description: null,
        language: null,
        is_private: stat.is_private,
        is_fork: false,
        is_archived: false,
        stargazers_count: 0,
        pushed_at: stat.latest_story_at,
        default_branch: null,
        topics: [],
        story_count: stat.story_count,
        raw_commit_count: stat.raw_commit_count,
        latest_story_at: stat.latest_story_at,
        source: "history",
      });
    }

    // 3. Manually referenced repos from policy that aren't in GitHub/history yet
    const manualEntries = [...policy.included_repos, ...policy.excluded_repos];
    for (const entry of manualEntries) {
      const norm = normalizeRepoKey(entry);
      if (!norm) continue;
      const shortName = norm.includes("/") ? norm.split("/").pop() || norm : norm;
      const key = shortName.toLowerCase();
      if (byKey.has(key)) continue;
      const full = norm.includes("/") ? norm : `${username}/${norm}`;
      byKey.set(key, {
        name: shortName,
        full_name: full,
        html_url: `https://github.com/${full}`,
        description: null,
        language: null,
        is_private: false,
        is_fork: false,
        is_archived: false,
        stargazers_count: 0,
        pushed_at: null,
        default_branch: null,
        topics: [],
        story_count: 0,
        raw_commit_count: 0,
        latest_story_at: null,
        source: "manual",
      });
    }

    const repos = [...byKey.values()].sort((a, b) => {
      const tsA = a.pushed_at ? new Date(a.pushed_at).getTime() : 0;
      const tsB = b.pushed_at ? new Date(b.pushed_at).getTime() : 0;
      if (tsB !== tsA) return tsB - tsA;
      return a.name.localeCompare(b.name);
    });

    return NextResponse.json({
      policy,
      repos,
      username,
      hasToken: gh.hasToken,
      githubError: gh.error,
      fetchedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("GET /api/admin/clippings/repos failed:", error);
    return NextResponse.json(
      { error: "Failed to load repository sources" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/clippings/repos
 * Persists the updated RepoFetchPolicy.
 */
export async function PUT(request: Request) {
  if (!(await isAdminAuthenticated(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const sanitized = sanitizeRepoFetchPolicy(body);
    const saved = await saveRepoFetchPolicy(sanitized);
    return NextResponse.json({ ok: true, policy: saved });
  } catch (error) {
    console.error("PUT /api/admin/clippings/repos failed:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to save repository fetch policy",
      },
      { status: 500 }
    );
  }
}
