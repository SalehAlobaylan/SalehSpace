"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Archive,
  Check,
  CheckCircle2,
  ExternalLink,
  Filter,
  FolderGit2,
  GitBranch,
  GitFork,
  Globe,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import {
  DEFAULT_REPO_POLICY,
  evaluateRepoPolicy,
  formatDecisionReason,
  normalizeRepoKey,
  repoMatchesEntry,
  repoMatchesPattern,
  type RepoDiscoveryItem,
  type RepoEvaluationResult,
  type RepoFetchPolicy,
  type RepoPatternRule,
  type RepoPolicyMode,
} from "@/lib/repoSources";

interface RepoSourcesManagerProps {
  onSummaryChange?: (summary: { included: number; total: number }) => void;
  onToast?: (msg: string) => void;
}

type FilterTab =
  | "all"
  | "included"
  | "excluded"
  | "manual"
  | "clippings"
  | "private"
  | "active30d";

type SortKey = "pushed" | "clippings" | "stars" | "name";

const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178C6",
  JavaScript: "#F1E05A",
  Python: "#3572A5",
  Go: "#00ADD8",
  Rust: "#DEA584",
  Swift: "#F05138",
  Dart: "#00B4AB",
  HTML: "#E34C26",
  CSS: "#563D7C",
  Shell: "#89E051",
  Java: "#B07219",
  "C++": "#F34B7D",
  C: "#555555",
  SQL: "#E38C00",
};

const QUICK_PATTERNS: Array<{ pattern: string; action: "exclude" | "include"; label: string }> = [
  { pattern: "test-*", action: "exclude", label: "Exclude test-*" },
  { pattern: "*-sandbox", action: "exclude", label: "Exclude *-sandbox" },
  { pattern: "*-archive", action: "exclude", label: "Exclude *-archive" },
  { pattern: "demo-*", action: "exclude", label: "Exclude demo-*" },
];

function formatRelativeTime(iso: string | null): string {
  if (!iso) return "No push date";
  const diffMs = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 0) return "Just now";
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

function isWithinDays(iso: string | null, days: number): boolean {
  if (!iso) return false;
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return false;
  return Date.now() - ts <= days * 86_400_000;
}

function policiesEqual(a: RepoFetchPolicy, b: RepoFetchPolicy): boolean {
  return (
    a.mode === b.mode &&
    a.include_private === b.include_private &&
    a.include_forks === b.include_forks &&
    a.include_archived === b.include_archived &&
    JSON.stringify(a.included_repos) === JSON.stringify(b.included_repos) &&
    JSON.stringify(a.excluded_repos) === JSON.stringify(b.excluded_repos) &&
    JSON.stringify(a.pattern_rules) === JSON.stringify(b.pattern_rules)
  );
}

export default function RepoSourcesManager({
  onSummaryChange,
  onToast,
}: RepoSourcesManagerProps) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [githubError, setGithubError] = useState<string | null>(null);
  const [hasToken, setHasToken] = useState(false);
  const [username, setUsername] = useState("salehalobaylan");

  const [repos, setRepos] = useState<RepoDiscoveryItem[]>([]);
  const [savedPolicy, setSavedPolicy] = useState<RepoFetchPolicy>(DEFAULT_REPO_POLICY);
  const [policy, setPolicy] = useState<RepoFetchPolicy>(DEFAULT_REPO_POLICY);

  // Explorer filters
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [languageFilter, setLanguageFilter] = useState<string>("all");
  const [sortKey, setSortKey] = useState<SortKey>("pushed");

  // Rule & custom repo builders
  const [newPattern, setNewPattern] = useState("");
  const [newPatternAction, setNewPatternAction] = useState<"exclude" | "include">("exclude");
  const [customRepoInput, setCustomRepoInput] = useState("");
  const [customRepoAction, setCustomRepoAction] = useState<"include" | "exclude">("include");

  const loadRepos = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/admin/clippings/repos", { cache: "no-store" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Failed to load repositories (${res.status})`);
      }
      const data = (await res.json()) as {
        policy: RepoFetchPolicy;
        repos: RepoDiscoveryItem[];
        username: string;
        hasToken: boolean;
        githubError: string | null;
      };
      setRepos(data.repos || []);
      setSavedPolicy(data.policy || DEFAULT_REPO_POLICY);
      setPolicy(data.policy || DEFAULT_REPO_POLICY);
      setUsername(data.username || "salehalobaylan");
      setHasToken(Boolean(data.hasToken));
      setGithubError(data.githubError || null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load repositories");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadRepos(false);
  }, [loadRepos]);

  const isDirty = useMemo(
    () => !policiesEqual(policy, savedPolicy),
    [policy, savedPolicy]
  );

  // Evaluate every discovered repo against the live policy
  const evaluatedRepos = useMemo(() => {
    return repos.map((repo) => ({
      repo,
      evalResult: evaluateRepoPolicy(repo, policy),
    }));
  }, [repos, policy]);

  const counts = useMemo(() => {
    let included = 0;
    let excluded = 0;
    let manual = 0;
    let clippings = 0;
    let priv = 0;
    let active30d = 0;

    for (const { repo, evalResult } of evaluatedRepos) {
      if (evalResult.included) included++;
      else excluded++;
      if (evalResult.override !== "auto") manual++;
      if (repo.story_count > 0) clippings++;
      if (repo.is_private) priv++;
      if (isWithinDays(repo.pushed_at, 30)) active30d++;
    }

    return {
      all: evaluatedRepos.length,
      included,
      excluded,
      manual,
      clippings,
      private: priv,
      active30d,
    };
  }, [evaluatedRepos]);

  useEffect(() => {
    if (!loading) {
      onSummaryChange?.({ included: counts.included, total: counts.all });
    }
  }, [counts.included, counts.all, loading, onSummaryChange]);

  const languages = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of repos) {
      if (!r.language) continue;
      map.set(r.language, (map.get(r.language) ?? 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [repos]);

  const filteredRepos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = evaluatedRepos.filter(({ repo, evalResult }) => {
      if (activeTab === "included" && !evalResult.included) return false;
      if (activeTab === "excluded" && evalResult.included) return false;
      if (activeTab === "manual" && evalResult.override === "auto") return false;
      if (activeTab === "clippings" && repo.story_count === 0) return false;
      if (activeTab === "private" && !repo.is_private) return false;
      if (activeTab === "active30d" && !isWithinDays(repo.pushed_at, 30)) return false;

      if (languageFilter !== "all" && (repo.language || "") !== languageFilter) {
        return false;
      }

      if (q) {
        const hay = [
          repo.name,
          repo.full_name,
          repo.description || "",
          repo.language || "",
          ...repo.topics,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    list.sort((a, b) => {
      if (sortKey === "clippings") {
        if (b.repo.story_count !== a.repo.story_count) {
          return b.repo.story_count - a.repo.story_count;
        }
      } else if (sortKey === "stars") {
        if (b.repo.stargazers_count !== a.repo.stargazers_count) {
          return b.repo.stargazers_count - a.repo.stargazers_count;
        }
      } else if (sortKey === "name") {
        return a.repo.name.localeCompare(b.repo.name);
      }
      const tsA = a.repo.pushed_at ? new Date(a.repo.pushed_at).getTime() : 0;
      const tsB = b.repo.pushed_at ? new Date(b.repo.pushed_at).getTime() : 0;
      if (tsB !== tsA) return tsB - tsA;
      return a.repo.name.localeCompare(b.repo.name);
    });

    return list;
  }, [evaluatedRepos, activeTab, languageFilter, searchQuery, sortKey]);

  const setRepoOverride = useCallback(
    (repo: RepoDiscoveryItem, next: "include" | "exclude" | "auto") => {
      const key = normalizeRepoKey(repo.name);
      setPolicy((prev) => {
        const included = prev.included_repos.filter((e) => !repoMatchesEntry(repo, e));
        const excluded = prev.excluded_repos.filter((e) => !repoMatchesEntry(repo, e));
        if (next === "include") included.push(key);
        if (next === "exclude") excluded.push(key);
        return {
          ...prev,
          included_repos: included,
          excluded_repos: excluded,
        };
      });
    },
    []
  );

  const applyBulkOverride = (next: "include" | "exclude" | "auto") => {
    if (filteredRepos.length === 0) return;
    setPolicy((prev) => {
      let included = [...prev.included_repos];
      let excluded = [...prev.excluded_repos];
      for (const { repo } of filteredRepos) {
        included = included.filter((e) => !repoMatchesEntry(repo, e));
        excluded = excluded.filter((e) => !repoMatchesEntry(repo, e));
        const key = normalizeRepoKey(repo.name);
        if (next === "include") included.push(key);
        if (next === "exclude") excluded.push(key);
      }
      return {
        ...prev,
        included_repos: [...new Set(included)],
        excluded_repos: [...new Set(excluded)],
      };
    });
  };

  const applyPresetActive90d = () => {
    const activeNames = repos
      .filter((r) => !r.is_fork && !r.is_archived && isWithinDays(r.pushed_at, 90))
      .map((r) => normalizeRepoKey(r.name));
    setPolicy((prev) => ({
      ...prev,
      mode: "include_only",
      included_repos: [...new Set(activeNames)],
      excluded_repos: [],
    }));
    onToast?.(`Preset applied: Allowlist with ${activeNames.length} active repos (90d).`);
  };

  const applyPresetWithClippings = () => {
    const withClippings = repos
      .filter((r) => r.story_count > 0)
      .map((r) => normalizeRepoKey(r.name));
    setPolicy((prev) => ({
      ...prev,
      mode: "include_only",
      included_repos: [...new Set(withClippings)],
      excluded_repos: [],
    }));
    onToast?.(`Preset applied: Allowlist with ${withClippings.length} repos that have clippings.`);
  };

  const handleAddPattern = (patternRaw?: string, actionOverride?: "exclude" | "include") => {
    const pat = (patternRaw ?? newPattern).trim();
    const action = actionOverride ?? newPatternAction;
    if (!pat) return;
    setPolicy((prev) => {
      const exists = prev.pattern_rules.some(
        (r) => r.pattern.toLowerCase() === pat.toLowerCase() && r.action === action
      );
      if (exists) return prev;
      const nextRule: RepoPatternRule = {
        id: `rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        pattern: pat,
        action,
      };
      return {
        ...prev,
        pattern_rules: [...prev.pattern_rules, nextRule],
      };
    });
    if (!patternRaw) setNewPattern("");
  };

  const handleRemovePattern = (id: string) => {
    setPolicy((prev) => ({
      ...prev,
      pattern_rules: prev.pattern_rules.filter((r) => r.id !== id),
    }));
  };

  const handleAddCustomRepo = (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizeRepoKey(customRepoInput);
    if (!norm) return;
    const shortName = norm.includes("/") ? norm.split("/").pop() || norm : norm;
    const fullName = norm.includes("/") ? norm : `${username}/${norm}`;

    // Add to local discovery list if not already present
    setRepos((prev) => {
      if (prev.some((r) => normalizeRepoKey(r.name) === shortName || normalizeRepoKey(r.full_name) === fullName)) {
        return prev;
      }
      return [
        {
          name: shortName,
          full_name: fullName,
          html_url: `https://github.com/${fullName}`,
          description: "Manually added repository",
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
        },
        ...prev,
      ];
    });

    setPolicy((prev) => {
      const included = prev.included_repos.filter((item) => item !== norm && item !== shortName);
      const excluded = prev.excluded_repos.filter((item) => item !== norm && item !== shortName);
      if (customRepoAction === "include") included.push(norm);
      else excluded.push(norm);
      return {
        ...prev,
        included_repos: included,
        excluded_repos: excluded,
      };
    });

    setCustomRepoInput("");
  };

  const handleSavePolicy = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/clippings/repos", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(policy),
      });
      const json = (await res.json()) as { ok?: boolean; policy?: RepoFetchPolicy; error?: string };
      if (!res.ok || !json.policy) {
        throw new Error(json.error || "Failed to save policy");
      }
      setSavedPolicy(json.policy);
      setPolicy(json.policy);
      onToast?.(
        `Saved fetch policy · ${counts.included} of ${counts.all} repos active for sync.`
      );
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : "Failed to save fetch policy");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1600px] w-full mx-auto p-6 space-y-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-20 rounded-xl bg-[#075B57]/60 border border-[#40E0D0]/15 animate-pulse"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 h-96 rounded-2xl bg-[#075B57]/60 border border-[#40E0D0]/15 animate-pulse" />
          <div className="lg:col-span-8 h-96 rounded-2xl bg-[#075B57]/60 border border-[#40E0D0]/15 animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 max-w-[1600px] w-full mx-auto p-6 space-y-5" dir="ltr">
      {/* Top Telemetry & Save Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#40E0D0]/25 bg-[#075B57]/75 px-5 py-4 shadow-lg">
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <div className="flex items-center gap-2">
              <FolderGit2 className="w-4 h-4 text-[#40E0D0]" />
              <h2 className="text-sm font-semibold tracking-tight text-[#FDF4E3]">
                Repository Fetch Sources
              </h2>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono border ${
                  hasToken
                    ? "bg-[#40E0D0]/15 text-[#40E0D0] border-[#40E0D0]/35"
                    : "bg-[#FFB703]/15 text-[#FFB703] border-[#FFB703]/35"
                }`}
              >
                {hasToken ? `@${username} · Full Access` : `@${username} · Public Only`}
              </span>
            </div>
            <p className="text-xs text-[#FDF4E3]/70 mt-1">
              Control which GitHub repositories are polled by the Clippings sync pipeline.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="px-3 py-1.5 rounded-xl bg-[#064E4B] border border-[#40E0D0]/35 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#40E0D0]" />
              <div>
                <div className="text-sm font-mono font-bold text-[#40E0D0] leading-none">
                  {counts.included}
                </div>
                <div className="text-[10px] font-mono text-[#FDF4E3]/60 mt-0.5">
                  Will Fetch
                </div>
              </div>
            </div>

            <div className="px-3 py-1.5 rounded-xl bg-[#064E4B] border border-[#FDF4E3]/15 flex items-center gap-2">
              <XCircle className="w-4 h-4 text-rose-300/80" />
              <div>
                <div className="text-sm font-mono font-bold text-[#FDF4E3]/85 leading-none">
                  {counts.excluded}
                </div>
                <div className="text-[10px] font-mono text-[#FDF4E3]/60 mt-0.5">
                  Excluded
                </div>
              </div>
            </div>

            <div className="px-3 py-1.5 rounded-xl bg-[#064E4B] border border-[#FFB703]/25 flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#FFB703]" />
              <div>
                <div className="text-sm font-mono font-bold text-[#FFB703] leading-none">
                  {counts.manual}
                </div>
                <div className="text-[10px] font-mono text-[#FDF4E3]/60 mt-0.5">
                  Overrides
                </div>
              </div>
            </div>

            <div className="px-3 py-1.5 rounded-xl bg-[#064E4B] border border-[#40E0D0]/20 flex items-center gap-2">
              <Filter className="w-4 h-4 text-[#40E0D0]/80" />
              <div>
                <div className="text-sm font-mono font-bold text-[#FDF4E3]/90 leading-none">
                  {policy.pattern_rules.length}
                </div>
                <div className="text-[10px] font-mono text-[#FDF4E3]/60 mt-0.5">
                  Rules
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => loadRepos(true)}
            disabled={refreshing || saving}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#40E0D0]/30 bg-[#064E4B] hover:border-[#40E0D0] text-xs font-mono text-[#FDF4E3]/90 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#40E0D0] ${refreshing ? "animate-spin" : ""}`} />
            <span>Refresh GitHub</span>
          </button>

          {isDirty && (
            <button
              type="button"
              onClick={() => setPolicy(savedPolicy)}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#FDF4E3]/25 bg-transparent hover:border-[#FDF4E3]/60 text-xs font-mono text-[#FDF4E3]/80 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Revert</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSavePolicy}
            disabled={!isDirty || saving}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-mono font-semibold transition cursor-pointer disabled:cursor-not-allowed ${
              isDirty
                ? "bg-[#40E0D0] text-[#054A47] hover:opacity-90 shadow-md shadow-[#40E0D0]/20"
                : "bg-[#064E4B] text-[#FDF4E3]/45 border border-[#40E0D0]/15"
            }`}
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? "Saving..." : isDirty ? "Save Fetch Policy" : "Saved"}</span>
          </button>
        </div>
      </div>

      {/* Warnings / Errors */}
      {(loadError || githubError) && (
        <div className="rounded-xl border border-[#FFB703]/40 bg-[#FFB703]/10 px-4 py-3 text-xs font-mono text-[#FDF4E3] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#FFB703] shrink-0" />
            <span>
              {loadError || `GitHub discovery warning: ${githubError}. Showing cached/historical repos.`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => loadRepos(true)}
            className="underline text-[#FFB703] cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Main 12-Col Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 4 Cols: Policy Engine, Global Toggles, Pattern Rules, Manual Add */}
        <div className="lg:col-span-4 space-y-4">
          {/* 1. Policy Mode Selector */}
          <section className="rounded-2xl border border-[#40E0D0]/25 bg-[#075B57]/75 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#FFB703]">
                1 · Fetch Mode
              </span>
              <span className="text-[10px] font-mono text-[#FDF4E3]/55">
                Controls new repos
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {(
                [
                  {
                    id: "exclude_selected" as RepoPolicyMode,
                    title: "Fetch All Except Excluded",
                    badge: "Denylist",
                    desc: "Auto-includes new repos as you create them unless excluded manually or by a rule.",
                  },
                  {
                    id: "include_only" as RepoPolicyMode,
                    title: "Fetch Only Included",
                    badge: "Allowlist",
                    desc: "Strict curated mode. Only repos you pin Include or match an Include rule are fetched.",
                  },
                ] as const
              ).map((option) => {
                const active = policy.mode === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setPolicy((p) => ({ ...p, mode: option.id }))}
                    className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                      active
                        ? "bg-[#0E8B85]/80 border-[#40E0D0] shadow-md"
                        : "bg-[#064E4B]/70 border-[#40E0D0]/15 hover:border-[#40E0D0]/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#FDF4E3] flex items-center gap-2">
                        <span
                          className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                            active
                              ? "border-[#40E0D0] bg-[#40E0D0]"
                              : "border-[#FDF4E3]/40"
                          }`}
                        >
                          {active && <Check className="w-2.5 h-2.5 text-[#054A47]" />}
                        </span>
                        {option.title}
                      </span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#054A47]/80 text-[#40E0D0]">
                        {option.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#FDF4E3]/70 mt-1.5 leading-relaxed pl-5">
                      {option.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Global Scope Filters */}
          <section className="rounded-2xl border border-[#40E0D0]/25 bg-[#075B57]/75 p-4 space-y-2.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#FFB703] block">
              2 · Global Filters
            </span>

            {(
              [
                {
                  key: "include_private" as const,
                  icon: Lock,
                  label: "Private Repositories",
                  hint: "Automatically redacted in public clippings",
                },
                {
                  key: "include_forks" as const,
                  icon: GitFork,
                  label: "Forked Repositories",
                  hint: "Include commits pushed to forks",
                },
                {
                  key: "include_archived" as const,
                  icon: Archive,
                  label: "Archived Repositories",
                  hint: "Include read-only archived repos",
                },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const enabled = policy[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    setPolicy((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                  }
                  className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-[#064E4B]/80 border border-[#40E0D0]/15 hover:border-[#40E0D0]/40 transition cursor-pointer text-left"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        enabled ? "text-[#40E0D0]" : "text-[#FDF4E3]/45"
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#FDF4E3]">
                        {item.label}
                      </div>
                      <div className="text-[10px] text-[#FDF4E3]/60 truncate">
                        {item.hint}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                      enabled ? "bg-[#40E0D0] justify-end" : "bg-[#054A47] justify-start border border-[#FDF4E3]/20"
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full transition-transform ${
                        enabled ? "bg-[#054A47]" : "bg-[#FDF4E3]/60"
                      }`}
                    />
                  </span>
                </button>
              );
            })}
          </section>

          {/* 3. Wildcard Pattern Rules */}
          <section className="rounded-2xl border border-[#40E0D0]/25 bg-[#075B57]/75 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#FFB703]">
                3 · Wildcard Rules
              </span>
              <span className="text-[10px] font-mono text-[#FDF4E3]/55">
                Supports * and ?
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAddPattern();
              }}
              className="flex gap-1.5"
            >
              <select
                value={newPatternAction}
                onChange={(e) =>
                  setNewPatternAction(e.target.value as "exclude" | "include")
                }
                className="px-2 py-1.5 rounded-lg bg-[#064E4B] border border-[#40E0D0]/25 text-[11px] font-mono text-[#FDF4E3]"
              >
                <option value="exclude">Exclude</option>
                <option value="include">Include</option>
              </select>
              <input
                type="text"
                value={newPattern}
                onChange={(e) => setNewPattern(e.target.value)}
                placeholder="e.g. test-* or *-archive"
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[#064E4B] border border-[#40E0D0]/25 text-xs font-mono text-[#FDF4E3] placeholder:text-[#FDF4E3]/40 focus:outline-none focus:border-[#40E0D0]"
              />
              <button
                type="submit"
                disabled={!newPattern.trim()}
                className="px-2.5 py-1.5 rounded-lg bg-[#40E0D0] text-[#054A47] font-semibold text-xs hover:opacity-90 disabled:opacity-40 cursor-pointer"
                title="Add wildcard rule"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            {/* Quick starter patterns */}
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PATTERNS.map((qp) => {
                const alreadyAdded = policy.pattern_rules.some(
                  (r) =>
                    r.pattern.toLowerCase() === qp.pattern &&
                    r.action === qp.action
                );
                if (alreadyAdded) return null;
                return (
                  <button
                    key={qp.pattern}
                    type="button"
                    onClick={() => handleAddPattern(qp.pattern, qp.action)}
                    className="px-2 py-0.5 rounded-md border border-dashed border-[#40E0D0]/30 bg-[#064E4B]/50 hover:border-[#40E0D0] text-[10px] font-mono text-[#FDF4E3]/75 hover:text-[#40E0D0] transition cursor-pointer"
                  >
                    + {qp.label}
                  </button>
                );
              })}
            </div>

            {/* Active Rules List */}
            {policy.pattern_rules.length > 0 ? (
              <div className="space-y-1.5 pt-1">
                {policy.pattern_rules.map((rule) => {
                  const matchCount = repos.filter((r) =>
                    repoMatchesPattern(r, rule.pattern)
                  ).length;
                  return (
                    <div
                      key={rule.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#064E4B] border border-[#40E0D0]/20"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono uppercase ${
                            rule.action === "include"
                              ? "bg-[#40E0D0]/20 text-[#40E0D0]"
                              : "bg-rose-400/20 text-rose-200"
                          }`}
                        >
                          {rule.action}
                        </span>
                        <code className="text-xs font-mono text-[#FDF4E3] truncate">
                          {rule.pattern}
                        </code>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] font-mono text-[#FDF4E3]/60">
                          {matchCount} {matchCount === 1 ? "match" : "matches"}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemovePattern(rule.id)}
                          className="p-0.5 text-[#FDF4E3]/50 hover:text-rose-200 cursor-pointer"
                          title="Remove rule"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-[11px] text-[#FDF4E3]/55 italic">
                No wildcard rules yet. Manual per-repo overrides always take precedence over rules.
              </p>
            )}
          </section>

          {/* 4. Add Custom / Org Repo Manually */}
          <section className="rounded-2xl border border-[#40E0D0]/25 bg-[#075B57]/75 p-4 space-y-2.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#FFB703] block">
              4 · Add Repo Manually
            </span>
            <p className="text-[11px] text-[#FDF4E3]/65">
              Include or exclude an org repo or any repository not listed in your top 100.
            </p>
            <form onSubmit={handleAddCustomRepo} className="flex gap-1.5">
              <select
                value={customRepoAction}
                onChange={(e) =>
                  setCustomRepoAction(e.target.value as "include" | "exclude")
                }
                className="px-2 py-1.5 rounded-lg bg-[#064E4B] border border-[#40E0D0]/25 text-[11px] font-mono text-[#FDF4E3]"
              >
                <option value="include">Include</option>
                <option value="exclude">Exclude</option>
              </select>
              <input
                type="text"
                value={customRepoInput}
                onChange={(e) => setCustomRepoInput(e.target.value)}
                placeholder="owner/repo or repo-name"
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[#064E4B] border border-[#40E0D0]/25 text-xs font-mono text-[#FDF4E3] placeholder:text-[#FDF4E3]/40 focus:outline-none focus:border-[#40E0D0]"
              />
              <button
                type="submit"
                disabled={!customRepoInput.trim()}
                className="px-2.5 py-1.5 rounded-lg bg-[#0E8B85] border border-[#40E0D0]/40 text-[#FDF4E3] text-xs font-mono hover:border-[#40E0D0] disabled:opacity-40 cursor-pointer"
              >
                Add
              </button>
            </form>
          </section>
        </div>

        {/* Right 8 Cols: Interactive Repo Explorer & Tri-State Selector */}
        <div className="lg:col-span-8 rounded-2xl border border-[#40E0D0]/25 bg-[#075B57]/75 overflow-hidden flex flex-col shadow-xl">
          {/* Search + Tabs + Presets Header */}
          <div className="p-4 border-b border-[#40E0D0]/20 space-y-3 bg-[#064E4B]/55">
            {/* Search & Sort Row */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-[#40E0D0]/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search repos by name, description, language, or topic..."
                  className="w-full pl-9 pr-8 py-2 rounded-xl bg-[#054A47] border border-[#40E0D0]/25 text-xs text-[#FDF4E3] placeholder:text-[#FDF4E3]/45 focus:outline-none focus:border-[#40E0D0]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#FDF4E3]/50 hover:text-[#FDF4E3] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                value={languageFilter}
                onChange={(e) => setLanguageFilter(e.target.value)}
                className="px-2.5 py-2 rounded-xl bg-[#054A47] border border-[#40E0D0]/25 text-xs font-mono text-[#FDF4E3]"
              >
                <option value="all">All Languages</option>
                {languages.map(([lang, count]) => (
                  <option key={lang} value={lang}>
                    {lang} ({count})
                  </option>
                ))}
              </select>

              <select
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as SortKey)}
                className="px-2.5 py-2 rounded-xl bg-[#054A47] border border-[#40E0D0]/25 text-xs font-mono text-[#FDF4E3]"
              >
                <option value="pushed">Sort: Recently Pushed</option>
                <option value="clippings">Sort: Most Clippings</option>
                <option value="stars">Sort: Stars</option>
                <option value="name">Sort: Name A–Z</option>
              </select>
            </div>

            {/* Facet Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all" as FilterTab, label: "All", count: counts.all },
                  { id: "included" as FilterTab, label: "Will Fetch", count: counts.included },
                  { id: "excluded" as FilterTab, label: "Excluded", count: counts.excluded },
                  { id: "manual" as FilterTab, label: "Overrides", count: counts.manual },
                  { id: "clippings" as FilterTab, label: "Has Clippings", count: counts.clippings },
                  { id: "active30d" as FilterTab, label: "Active 30d", count: counts.active30d },
                  { id: "private" as FilterTab, label: "Private", count: counts.private },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono transition cursor-pointer ${
                      active
                        ? "bg-[#40E0D0] text-[#054A47] font-semibold"
                        : "bg-[#054A47]/80 text-[#FDF4E3]/75 hover:text-[#FDF4E3] border border-[#40E0D0]/15"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                        active
                          ? "bg-[#054A47]/20 text-[#054A47]"
                          : "bg-[#075B57] text-[#FDF4E3]/65"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Bulk Actions & Smart Presets Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#40E0D0]/15">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#FDF4E3]/55 mr-1">
                  Bulk ({filteredRepos.length}):
                </span>
                <button
                  type="button"
                  onClick={() => applyBulkOverride("include")}
                  disabled={filteredRepos.length === 0}
                  className="px-2 py-1 rounded-md bg-[#40E0D0]/15 border border-[#40E0D0]/35 text-[11px] font-mono text-[#40E0D0] hover:bg-[#40E0D0]/25 transition cursor-pointer disabled:opacity-40"
                >
                  Include All Shown
                </button>
                <button
                  type="button"
                  onClick={() => applyBulkOverride("exclude")}
                  disabled={filteredRepos.length === 0}
                  className="px-2 py-1 rounded-md bg-rose-400/15 border border-rose-300/35 text-[11px] font-mono text-rose-200 hover:bg-rose-400/25 transition cursor-pointer disabled:opacity-40"
                >
                  Exclude All Shown
                </button>
                <button
                  type="button"
                  onClick={() => applyBulkOverride("auto")}
                  disabled={filteredRepos.length === 0}
                  className="px-2 py-1 rounded-md bg-[#054A47] border border-[#FDF4E3]/20 text-[11px] font-mono text-[#FDF4E3]/75 hover:border-[#FDF4E3]/50 transition cursor-pointer disabled:opacity-40"
                >
                  Reset to Auto
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#FFB703]/80 mr-1">
                  Presets:
                </span>
                <button
                  type="button"
                  onClick={applyPresetActive90d}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#FFB703]/35 bg-[#FFB703]/10 hover:bg-[#FFB703]/20 text-[11px] font-mono text-[#FFB703] transition cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Active 90d Only</span>
                </button>
                <button
                  type="button"
                  onClick={applyPresetWithClippings}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#40E0D0]/30 bg-[#054A47] hover:border-[#40E0D0] text-[11px] font-mono text-[#FDF4E3]/85 transition cursor-pointer"
                >
                  <Layers className="w-3 h-3 text-[#40E0D0]" />
                  <span>With Clippings Only</span>
                </button>
              </div>
            </div>
          </div>

          {/* Repo Rows List */}
          <div className="divide-y divide-[#40E0D0]/12 max-h-[680px] overflow-y-auto">
            {filteredRepos.length === 0 ? (
              <div className="py-16 px-6 text-center space-y-2">
                <p className="text-sm font-medium text-[#FDF4E3]/85">
                  No repositories match your current filter.
                </p>
                <p className="text-xs text-[#FDF4E3]/55">
                  Try clearing your search query or switching to the &ldquo;All&rdquo; tab.
                </p>
              </div>
            ) : (
              filteredRepos.map(({ repo, evalResult }) => (
                <RepoRow
                  key={repo.full_name}
                  repo={repo}
                  evalResult={evalResult}
                  onChangeOverride={(next) => setRepoOverride(repo, next)}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function RepoRow({
  repo,
  evalResult,
  onChangeOverride,
}: {
  repo: RepoDiscoveryItem;
  evalResult: RepoEvaluationResult;
  onChangeOverride: (next: "include" | "exclude" | "auto") => void;
}) {
  const langColor = repo.language ? LANGUAGE_COLORS[repo.language] || "#40E0D0" : null;
  const reasonLabel = formatDecisionReason(evalResult);

  return (
    <div
      className={`group relative px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
        evalResult.included
          ? "bg-[#075B57]/35 hover:bg-[#0E8B85]/35"
          : "bg-[#054A47]/45 hover:bg-[#064E4B]/70 opacity-85 hover:opacity-100"
      }`}
    >
      {/* Left accent stripe */}
      <span
        className={`absolute left-0 top-2 bottom-2 w-1 rounded-r-full transition-colors ${
          evalResult.included ? "bg-[#40E0D0]" : "bg-rose-300/40"
        }`}
      />

      {/* Repo Details */}
      <div className="min-w-0 flex-1 pl-2 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          {repo.html_url ? (
            <a
              href={repo.html_url}
              target="_blank"
              rel="noreferrer"
              className="text-sm font-semibold text-[#FDF4E3] hover:text-[#40E0D0] inline-flex items-center gap-1.5 transition truncate"
            >
              <span className="truncate">{repo.name}</span>
              <ExternalLink className="w-3 h-3 opacity-50 shrink-0" />
            </a>
          ) : (
            <span className="text-sm font-semibold text-[#FDF4E3] truncate">
              {repo.name}
            </span>
          )}

          {/* Visibility & flags */}
          {repo.is_private ? (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#FFB703]/15 border border-[#FFB703]/35 text-[10px] font-mono text-[#FFB703]">
              <Lock className="w-2.5 h-2.5" />
              Private
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#054A47] border border-[#40E0D0]/20 text-[10px] font-mono text-[#FDF4E3]/65">
              <Globe className="w-2.5 h-2.5" />
              Public
            </span>
          )}

          {repo.is_fork && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#054A47] border border-[#FDF4E3]/15 text-[10px] font-mono text-[#FDF4E3]/60">
              <GitFork className="w-2.5 h-2.5" />
              Fork
            </span>
          )}

          {repo.is_archived && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#054A47] border border-[#FDF4E3]/15 text-[10px] font-mono text-[#FDF4E3]/60">
              <Archive className="w-2.5 h-2.5" />
              Archived
            </span>
          )}

          {repo.story_count > 0 && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#40E0D0]/15 border border-[#40E0D0]/35 text-[10px] font-mono text-[#40E0D0]">
              <Sparkles className="w-2.5 h-2.5" />
              {repo.story_count} {repo.story_count === 1 ? "clipping" : "clippings"}
            </span>
          )}

          {repo.source === "manual" && (
            <span className="px-1.5 py-0.5 rounded bg-[#0E8B85]/60 text-[10px] font-mono text-[#FDF4E3]/80">
              Manual
            </span>
          )}
        </div>

        {repo.description && (
          <p className="text-xs text-[#FDF4E3]/70 line-clamp-1">{repo.description}</p>
        )}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-[#FDF4E3]/60">
          {repo.language && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: langColor || "#40E0D0" }}
              />
              <span>{repo.language}</span>
            </span>
          )}

          {repo.stargazers_count > 0 && (
            <span className="inline-flex items-center gap-1">
              <Star className="w-3 h-3 text-[#FFB703]" />
              {repo.stargazers_count}
            </span>
          )}

          <span>Pushed {formatRelativeTime(repo.pushed_at)}</span>

          {repo.raw_commit_count > 0 && (
            <span className="inline-flex items-center gap-1">
              <GitBranch className="w-3 h-3" />
              {repo.raw_commit_count} tracked
            </span>
          )}

          {/* Decision Reason Pill */}
          <span
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] ${
              evalResult.included
                ? "bg-[#40E0D0]/12 text-[#40E0D0]"
                : "bg-rose-400/12 text-rose-200/90"
            }`}
          >
            {evalResult.included ? (
              <ShieldCheck className="w-3 h-3" />
            ) : (
              <ShieldAlert className="w-3 h-3" />
            )}
            <span>{reasonLabel}</span>
          </span>
        </div>
      </div>

      {/* Right: Tri-State Segmented Control (Include | Auto | Exclude) */}
      <div className="shrink-0 flex items-center gap-1 p-1 rounded-xl bg-[#054A47] border border-[#40E0D0]/20 self-start sm:self-center">
        {(
          [
            { id: "include" as const, label: "Include" },
            { id: "auto" as const, label: "Auto" },
            { id: "exclude" as const, label: "Exclude" },
          ] as const
        ).map((seg) => {
          const isSelected = evalResult.override === seg.id;
          let activeStyles = "text-[#FDF4E3]/65 hover:text-[#FDF4E3]";
          if (isSelected) {
            if (seg.id === "include") {
              activeStyles = "bg-[#40E0D0] text-[#054A47] font-semibold shadow-sm";
            } else if (seg.id === "exclude") {
              activeStyles = "bg-rose-400/90 text-[#1F070C] font-semibold shadow-sm";
            } else {
              activeStyles =
                "bg-[#0E8B85] text-[#FDF4E3] font-semibold border border-[#40E0D0]/35";
            }
          }
          return (
            <button
              key={seg.id}
              type="button"
              onClick={() => onChangeOverride(seg.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition cursor-pointer ${activeStyles}`}
            >
              {seg.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
