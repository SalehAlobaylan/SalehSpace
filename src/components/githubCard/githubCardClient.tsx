"use client";

import Image from "next/image";
import { ArrowUpRight, Star } from "lucide-react";
import { useLocale } from "@/lib/localeContext";
import { getKnownProjectMeta } from "@/lib/clippingDisplay";
import type {
  GithubContributionCalendar,
  GithubLanguageShare,
  GithubRepo,
  GithubUser,
} from "@/lib/github";

interface GithubCardClientProps {
  user: GithubUser;
  repos: GithubRepo[];
  contributions: GithubContributionCalendar | null;
  languages: GithubLanguageShare[];
}

const HEATMAP_LEVEL_CLASS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "bg-[#FDF4E3]/[0.08]",
  1: "bg-[#40E0D0]/28",
  2: "bg-[#40E0D0]/55",
  3: "bg-[#40E0D0]/88",
  4: "bg-[#FFB703]",
};

const LANG_COLORS: Record<string, string> = {
  Go: "#40E0D0",
  TypeScript: "#FFB703",
  JavaScript: "#FDE047",
  Python: "#7DD3FC",
  Rust: "#FDBA74",
  Shell: "#A7F3D0",
  HTML: "#F9A8D4",
  CSS: "#C4B5FD",
  Java: "#FCA5A5",
};

const FALLBACK_PALETTE = [
  "#40E0D0",
  "#FFB703",
  "#7DD3FC",
  "#F9A8D4",
  "#C4B5FD",
];

function getLanguageColor(lang: string | null, index = 0): string {
  if (lang && LANG_COLORS[lang]) return LANG_COLORS[lang];
  return FALLBACK_PALETTE[index % FALLBACK_PALETTE.length];
}

function formatRelativePush(iso: string, locale: "en" | "ar"): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "";
  const diffDays = Math.max(0, Math.floor((Date.now() - ts) / 86_400_000));

  if (locale === "ar") {
    if (diffDays === 0) return "اليوم";
    if (diffDays === 1) return "أمس";
    if (diffDays === 2) return "منذ يومين";
    if (diffDays <= 10) return `منذ ${diffDays} أيام`;
    if (diffDays < 30) return `منذ ${diffDays} يوماً`;
    const months = Math.floor(diffDays / 30);
    if (months === 1) return "منذ شهر";
    if (months === 2) return "منذ شهرين";
    if (months <= 10) return `منذ ${months} أشهر`;
    return `منذ ${months} شهراً`;
  }

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "1d ago";
  if (diffDays < 30) return `${diffDays}d ago`;
  const months = Math.floor(diffDays / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

export default function GithubCardClient({
  user,
  repos,
  contributions,
  languages,
}: GithubCardClientProps) {
  const { t, locale, isRTL } = useLocale();
  const gh = t.github;

  return (
    <div
      className={`w-full space-y-6 text-[#FDF4E3] ${
        isRTL ? "text-right" : "text-left"
      }`}
    >
      {/* EDITORIAL IDENTITY HEADER */}
      <div
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#FDF4E3]/15 ${
          isRTL ? "sm:flex-row-reverse pl-8" : "pr-8"
        }`}
      >
        <div
          className={`flex items-center gap-4 min-w-0 ${
            isRTL ? "flex-row-reverse" : ""
          }`}
        >
          <Image
            src={user.avatar_url}
            alt={`${user.login} avatar`}
            width={64}
            height={64}
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full ring-2 ring-[#40E0D0]/30 shrink-0 object-cover"
          />
          <div className="min-w-0 space-y-1">
            <div
              className={`flex items-baseline gap-2.5 flex-wrap ${
                isRTL ? "flex-row-reverse" : ""
              }`}
            >
              <h2
                className={`text-xl sm:text-2xl md:text-3xl font-bold text-[#FDF4E3] leading-tight ${
                  isRTL ? "font-arabic" : "serif"
                }`}
              >
                {t.name}
              </h2>
              <span
                dir="ltr"
                className="text-xs font-mono text-[#FDF4E3]/55"
              >
                @{user.login}
              </span>
            </div>

            <div
              className={`flex items-center gap-2.5 text-xs sm:text-[13px] text-[#FDF4E3]/70 ${
                isRTL ? "flex-row-reverse font-arabic" : "font-mono"
              }`}
            >
              <span>
                {user.public_repos} {gh.repos}
              </span>
              <span className="opacity-40">·</span>
              <span>
                {user.followers} {gh.followers}
              </span>
            </div>
          </div>
        </div>

        <a
          href={user.html_url}
          target="_blank"
          rel="noreferrer"
          className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#40E0D0] text-[#054A47] hover:bg-[#5ce8da] text-xs sm:text-sm font-semibold transition-colors shrink-0 self-start sm:self-center ${
            isRTL ? "flex-row-reverse font-arabic" : ""
          }`}
        >
          <span>{gh.viewOnGithub}</span>
          <ArrowUpRight className="w-4 h-4 shrink-0" />
        </a>
      </div>

      {/* LIVE CONTRIBUTION HEATMAP + LANGUAGE MIX */}
      {(contributions || languages.length > 0) && (
        <div className="space-y-5">
          {contributions && contributions.weeks.length > 0 && (
            <div className="space-y-3">
              <div
                className={`flex items-baseline justify-between gap-3 flex-wrap ${
                  isRTL ? "flex-row-reverse" : ""
                }`}
              >
                <span
                  className={`text-xs text-[#FDF4E3]/65 ${
                    isRTL
                      ? "font-arabic"
                      : "uppercase tracking-[0.16em] font-mono"
                  }`}
                >
                  {gh.contributionsTitle}
                </span>
                <span
                  className={`text-xs sm:text-sm font-semibold text-[#FFB703] ${
                    isRTL ? "font-arabic" : "font-mono"
                  }`}
                >
                  {contributions.totalContributions.toLocaleString(
                    locale === "ar" ? "ar-SA" : "en-US"
                  )}{" "}
                  {gh.contributionsCount}
                </span>
              </div>

              <div
                dir="ltr"
                className="w-full overflow-x-auto no-scrollbar pb-1"
              >
                <div className="inline-flex gap-[2.5px] min-w-max">
                  {contributions.weeks.map((week, wIdx) => (
                    <div key={wIdx} className="flex flex-col gap-[2.5px]">
                      {week.days.map((day) => (
                        <span
                          key={day.date}
                          title={`${day.date}: ${day.count}`}
                          className={`w-[9.5px] h-[9.5px] sm:w-[10.5px] sm:h-[10.5px] rounded-[2px] transition-opacity hover:opacity-80 ${
                            HEATMAP_LEVEL_CLASS[day.level]
                          }`}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              <div
                className={`flex items-center gap-1.5 text-[10px] text-[#FDF4E3]/50 ${
                  isRTL
                    ? "flex-row-reverse justify-start font-arabic"
                    : "justify-end font-mono"
                }`}
              >
                <span>{gh.less}</span>
                {([0, 1, 2, 3, 4] as const).map((lvl) => (
                  <span
                    key={lvl}
                    className={`w-2.5 h-2.5 rounded-[2px] ${HEATMAP_LEVEL_CLASS[lvl]}`}
                  />
                ))}
                <span>{gh.more}</span>
              </div>
            </div>
          )}

          {languages.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[#FDF4E3]/10 gap-0.5">
                {languages.map((lang, idx) => (
                  <div
                    key={lang.name}
                    style={{
                      width: `${Math.max(lang.percent, 4)}%`,
                      backgroundColor: getLanguageColor(lang.name, idx),
                    }}
                    className="h-full first:rounded-l-full last:rounded-r-full opacity-90"
                    title={`${lang.name} ${lang.percent}%`}
                  />
                ))}
              </div>

              <div
                className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#FDF4E3]/75 ${
                  isRTL ? "flex-row-reverse" : ""
                }`}
              >
                {languages.map((lang, idx) => (
                  <span
                    key={lang.name}
                    className="inline-flex items-center gap-1.5 font-mono"
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: getLanguageColor(lang.name, idx) }}
                    />
                    <span className="text-[#FDF4E3]/90">{lang.name}</span>
                    <span className="text-[#FDF4E3]/50">{lang.percent}%</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ACTIVE REPOSITORIES — BORDERLESS HAIRLINE LIST */}
      {repos.length > 0 && (
        <div className="space-y-3">
          <div
            className={`flex items-center justify-between ${
              isRTL ? "flex-row-reverse" : ""
            }`}
          >
            <h3
              className={`text-xs text-[#FDF4E3]/65 ${
                isRTL
                  ? "font-arabic"
                  : "uppercase tracking-[0.16em] font-mono"
              }`}
            >
              {gh.recentRepos}
            </h3>
          </div>

          <div className="divide-y divide-[#FDF4E3]/12 border-t border-[#FDF4E3]/12">
            {repos.map((repo, idx) => {
              const meta = getKnownProjectMeta(repo.name, locale);
              const displayDescription =
                meta.tagline || repo.description || null;
              const showRawSlug =
                meta.name.toLowerCase() !== repo.name.toLowerCase();
              const pushedLabel = formatRelativePush(
                repo.pushed_at || repo.updated_at,
                locale
              );

              return (
                <a
                  key={repo.id}
                  href={repo.html_url}
                  target="_blank"
                  rel="noreferrer"
                  className={`group flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-6 py-3 -mx-3 px-3 rounded-xl hover:bg-[#FDF4E3]/[0.04] transition-colors ${
                    isRTL ? "sm:flex-row-reverse" : ""
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div
                      className={`flex items-center gap-2 flex-wrap ${
                        isRTL ? "flex-row-reverse" : ""
                      }`}
                    >
                      <span
                        className={`text-sm sm:text-base font-semibold text-[#FDF4E3] group-hover:text-[#FFB703] transition-colors ${
                          isRTL ? "font-arabic" : ""
                        }`}
                      >
                        {meta.name}
                      </span>
                      {showRawSlug && (
                        <span
                          dir="ltr"
                          className="text-[11px] font-mono text-[#FDF4E3]/40"
                        >
                          {repo.name}
                        </span>
                      )}
                    </div>

                    {displayDescription && (
                      <p
                        className={`text-xs sm:text-[13px] text-[#FDF4E3]/70 leading-relaxed line-clamp-1 ${
                          isRTL ? "font-arabic" : ""
                        }`}
                      >
                        {displayDescription}
                      </p>
                    )}
                  </div>

                  <div
                    className={`flex items-center gap-3.5 text-xs text-[#FDF4E3]/60 shrink-0 ${
                      isRTL ? "flex-row-reverse" : ""
                    }`}
                  >
                    {repo.language && (
                      <span className="inline-flex items-center gap-1.5 font-mono">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{
                            backgroundColor: getLanguageColor(repo.language, idx),
                          }}
                        />
                        <span>{repo.language}</span>
                      </span>
                    )}

                    {repo.stargazers_count > 0 && (
                      <span className="inline-flex items-center gap-1 font-mono text-[#FFB703]/90">
                        <Star className="w-3 h-3 fill-current" />
                        <span>{repo.stargazers_count}</span>
                      </span>
                    )}

                    {pushedLabel && (
                      <span
                        className={`text-[11px] text-[#FDF4E3]/50 ${
                          isRTL ? "font-arabic" : "font-mono"
                        }`}
                      >
                        {pushedLabel}
                      </span>
                    )}

                    <ArrowUpRight className="w-4 h-4 text-[#FDF4E3]/35 group-hover:text-[#40E0D0] transition-colors shrink-0" />
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
