export type RepoPolicyMode = "exclude_selected" | "include_only";

export interface RepoPatternRule {
  id: string;
  pattern: string;
  action: "include" | "exclude";
}

export interface RepoFetchPolicy {
  mode: RepoPolicyMode;
  included_repos: string[];
  excluded_repos: string[];
  include_private: boolean;
  include_forks: boolean;
  include_archived: boolean;
  pattern_rules: RepoPatternRule[];
  updated_at?: string | null;
}

export interface RepoDiscoveryItem {
  name: string;
  full_name: string;
  html_url: string | null;
  description: string | null;
  language: string | null;
  is_private: boolean;
  is_fork: boolean;
  is_archived: boolean;
  stargazers_count: number;
  pushed_at: string | null;
  default_branch: string | null;
  topics: string[];
  story_count: number;
  raw_commit_count: number;
  latest_story_at: string | null;
  source: "github" | "history" | "manual";
}

export type RepoDecisionReason =
  | "manual_include"
  | "manual_exclude"
  | "pattern_include"
  | "pattern_exclude"
  | "private_filter"
  | "fork_filter"
  | "archived_filter"
  | "default_mode"
  | "allowlist_mode";

export interface RepoEvaluationResult {
  included: boolean;
  reason: RepoDecisionReason;
  override: "include" | "exclude" | "auto";
  matchedPattern?: string;
}

export const DEFAULT_REPO_POLICY: RepoFetchPolicy = {
  mode: "exclude_selected",
  included_repos: [],
  excluded_repos: [],
  include_private: false,
  include_forks: false,
  include_archived: false,
  pattern_rules: [],
  updated_at: null,
};

export function normalizeRepoKey(raw: string): string {
  let clean = raw.trim().toLowerCase();
  for (const prefix of ["https://github.com/", "http://github.com/", "github.com/"]) {
    if (clean.startsWith(prefix)) {
      clean = clean.slice(prefix.length);
    }
  }
  if (clean.endsWith(".git")) {
    clean = clean.slice(0, -4);
  }
  return clean.replace(/^\/+|\/+$/g, "");
}

function getRepoShortName(key: string): string {
  const parts = key.split("/");
  return parts[parts.length - 1] || key;
}

export function repoMatchesEntry(
  repo: { name: string; full_name?: string | null },
  entry: string
): boolean {
  const normEntry = normalizeRepoKey(entry);
  if (!normEntry) return false;
  const repoName = normalizeRepoKey(repo.name);
  const fullName = repo.full_name ? normalizeRepoKey(repo.full_name) : "";
  if (normEntry.includes("/")) {
    return fullName === normEntry || getRepoShortName(normEntry) === repoName;
  }
  return (
    repoName === normEntry ||
    (fullName ? getRepoShortName(fullName) === normEntry : false)
  );
}

/**
 * Simple wildcard matcher supporting '*' and '?'.
 */
export function matchesGlobPattern(value: string, pattern: string): boolean {
  const text = value.trim().toLowerCase();
  const pat = pattern.trim().toLowerCase();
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

  while (pi < pat.length && pat[pi] === "*") {
    pi++;
  }

  return pi === pat.length;
}

export function repoMatchesPattern(
  repo: { name: string; full_name?: string | null },
  pattern: string
): boolean {
  if (matchesGlobPattern(repo.name, pattern)) return true;
  if (repo.full_name && matchesGlobPattern(repo.full_name, pattern)) return true;
  return false;
}

export function sanitizeRepoFetchPolicy(raw: unknown): RepoFetchPolicy {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_REPO_POLICY };
  }
  const obj = raw as Partial<RepoFetchPolicy>;
  const mode: RepoPolicyMode =
    obj.mode === "include_only" ? "include_only" : "exclude_selected";

  const dedupeList = (list: unknown): string[] => {
    if (!Array.isArray(list)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of list) {
      if (typeof item !== "string") continue;
      const norm = normalizeRepoKey(item);
      if (!norm || seen.has(norm)) continue;
      seen.add(norm);
      out.push(norm);
    }
    return out;
  };

  const included = dedupeList(obj.included_repos);
  const includedSet = new Set(included);
  const excluded = dedupeList(obj.excluded_repos).filter(
    (r) => !includedSet.has(r)
  );

  const patternRules: RepoPatternRule[] = [];
  if (Array.isArray(obj.pattern_rules)) {
    const seenPatterns = new Set<string>();
    for (let i = 0; i < obj.pattern_rules.length; i++) {
      const rule = obj.pattern_rules[i];
      if (!rule || typeof rule !== "object") continue;
      const pattern =
        typeof rule.pattern === "string" ? rule.pattern.trim() : "";
      const action = rule.action === "include" ? "include" : "exclude";
      if (!pattern || pattern.length > 80) continue;
      const dedupeKey = `${action}:${pattern.toLowerCase()}`;
      if (seenPatterns.has(dedupeKey)) continue;
      seenPatterns.add(dedupeKey);
      patternRules.push({
        id:
          typeof rule.id === "string" && rule.id.trim()
            ? rule.id.trim()
            : `rule-${i + 1}`,
        pattern,
        action,
      });
    }
  }

  return {
    mode,
    included_repos: included,
    excluded_repos: excluded,
    include_private: Boolean(obj.include_private),
    include_forks: Boolean(obj.include_forks),
    include_archived: Boolean(obj.include_archived),
    pattern_rules: patternRules.slice(0, 30),
    updated_at: typeof obj.updated_at === "string" ? obj.updated_at : null,
  };
}

export function evaluateRepoPolicy(
  repo: {
    name: string;
    full_name?: string | null;
    is_private?: boolean;
    is_fork?: boolean;
    is_archived?: boolean;
  },
  policy: RepoFetchPolicy
): RepoEvaluationResult {
  if (policy.included_repos.some((entry) => repoMatchesEntry(repo, entry))) {
    return {
      included: true,
      reason: "manual_include",
      override: "include",
    };
  }

  if (policy.excluded_repos.some((entry) => repoMatchesEntry(repo, entry))) {
    return {
      included: false,
      reason: "manual_exclude",
      override: "exclude",
    };
  }

  for (const rule of policy.pattern_rules) {
    if (repoMatchesPattern(repo, rule.pattern)) {
      return {
        included: rule.action === "include",
        reason:
          rule.action === "include" ? "pattern_include" : "pattern_exclude",
        override: "auto",
        matchedPattern: rule.pattern,
      };
    }
  }

  if (repo.is_fork && !policy.include_forks) {
    return { included: false, reason: "fork_filter", override: "auto" };
  }

  if (repo.is_archived && !policy.include_archived) {
    return { included: false, reason: "archived_filter", override: "auto" };
  }

  if (repo.is_private && !policy.include_private) {
    return { included: false, reason: "private_filter", override: "auto" };
  }

  if (policy.mode === "include_only") {
    return { included: false, reason: "allowlist_mode", override: "auto" };
  }

  return { included: true, reason: "default_mode", override: "auto" };
}

export function formatDecisionReason(result: RepoEvaluationResult): string {
  switch (result.reason) {
    case "manual_include":
      return "Pinned Include";
    case "manual_exclude":
      return "Excluded Manually";
    case "pattern_include":
      return `Rule: ${result.matchedPattern}`;
    case "pattern_exclude":
      return `Rule: ${result.matchedPattern}`;
    case "private_filter":
      return "Private Filter";
    case "fork_filter":
      return "Fork Filter";
    case "archived_filter":
      return "Archived Filter";
    case "allowlist_mode":
      return "Not in Allowlist";
    case "default_mode":
    default:
      return "Auto-Included";
  }
}
