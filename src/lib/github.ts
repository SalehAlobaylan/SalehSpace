export type GithubUser = {
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  followers: number;
  public_repos: number;
  html_url: string;
};

export type GithubRepo = {
  id: number;
  name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  updated_at: string;
  pushed_at: string;
  fork?: boolean;
  archived?: boolean;
  homepage?: string | null;
};

export type GithubContributionDay = {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
};

export type GithubContributionWeek = {
  days: GithubContributionDay[];
};

export type GithubContributionCalendar = {
  totalContributions: number;
  weeks: GithubContributionWeek[];
};

export type GithubLanguageShare = {
  name: string;
  count: number;
  percent: number;
};

const GITHUB_API = "https://api.github.com";
const GITHUB_GRAPHQL = "https://api.github.com/graphql";
const DEFAULT_FETCH_TIMEOUT_MS = 4500;

export function getGithubAuthHeaders(): HeadersInit {
  const token = process.env.GITHUB_TOKEN;
  if (token) {
    return { Authorization: `Bearer ${token}` };
  }
  return {};
}

export async function fetchWithTimeout(
  url: string,
  init: RequestInit & { timeoutMs?: number } = {}
) {
  const { timeoutMs = DEFAULT_FETCH_TIMEOUT_MS, ...options } = init;
  const controller = new AbortController();
  const timer = setTimeout(() => {
    try {
      controller.abort();
    } catch {}
  }, timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
      next: { revalidate: 1800 },
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchGithubUser(username: string): Promise<GithubUser> {
  const res = await fetchWithTimeout(`${GITHUB_API}/users/${username}`, {
    headers: getGithubAuthHeaders(),
  });
  if (!res.ok) throw new Error(`Failed to fetch GitHub user: ${res.status}`);
  return res.json();
}

export async function fetchGithubRepos(
  username: string,
  opts?: {
    limit?: number;
    sort?: "updated" | "pushed" | "created";
    direction?: "desc" | "asc";
  }
): Promise<GithubRepo[]> {
  const limit = Math.max(1, Math.min(100, opts?.limit ?? 12));
  const sort = opts?.sort ?? "pushed";
  const direction = opts?.direction ?? "desc";
  const url = `${GITHUB_API}/users/${username}/repos?per_page=${limit}&sort=${sort}&direction=${direction}&type=owner`;
  const res = await fetchWithTimeout(url, {
    headers: getGithubAuthHeaders(),
    timeoutMs: 4500,
  });
  if (!res.ok) throw new Error(`Failed to fetch repos: ${res.status}`);
  const data = (await res.json()) as GithubRepo[];
  return data.slice(0, limit);
}

const LEVEL_MAP: Record<string, 0 | 1 | 2 | 3 | 4> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

export async function fetchGithubContributions(
  username: string
): Promise<GithubContributionCalendar | null> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return null;

  const query = `
    query ($login: String!) {
      user(login: $login) {
        contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                contributionLevel
              }
            }
          }
        }
      }
    }
  `;

  try {
    const res = await fetchWithTimeout(GITHUB_GRAPHQL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query, variables: { login: username } }),
      timeoutMs: 5000,
    });

    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: {
        user?: {
          contributionsCollection?: {
            contributionCalendar?: {
              totalContributions: number;
              weeks: {
                contributionDays: {
                  date: string;
                  contributionCount: number;
                  contributionLevel: string;
                }[];
              }[];
            };
          };
        };
      };
    };

    const cal = json.data?.user?.contributionsCollection?.contributionCalendar;
    if (!cal) return null;

    return {
      totalContributions: cal.totalContributions,
      weeks: cal.weeks.map((w) => ({
        days: w.contributionDays.map((d) => ({
          date: d.date,
          count: d.contributionCount,
          level: LEVEL_MAP[d.contributionLevel] ?? 0,
        })),
      })),
    };
  } catch {
    return null;
  }
}

export function computeLanguageShares(
  repos: GithubRepo[],
  maxItems = 5
): GithubLanguageShare[] {
  const counts = new Map<string, number>();
  let total = 0;

  for (const repo of repos) {
    if (repo.fork || repo.archived || !repo.language) continue;
    counts.set(repo.language, (counts.get(repo.language) ?? 0) + 1);
    total += 1;
  }

  if (total === 0) return [];

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxItems)
    .map(([name, count]) => ({
      name,
      count,
      percent: Math.round((count / total) * 100),
    }));
}
