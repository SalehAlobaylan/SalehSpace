"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  ChevronLeft,
  ChevronRight,
  Code2,
  ExternalLink,
  GitCommitHorizontal,
  Image as ImageIcon,
  Lock,
  Sparkles,
} from "lucide-react";
import { useLocale } from "@/lib/localeContext";
import type {
  CommitStory,
  StoriesPayload,
  StoryCategory,
} from "@/lib/commitStoryTypes";
import CommitUniverseCanvas from "./commitUniverse/CommitUniverseCanvas";
import LivingMuralCanvas from "./commitUniverse/LivingMuralCanvas";

const CATEGORY_DOT: Record<StoryCategory, string> = {
  architecture: "bg-[#FFB703]",
  feature: "bg-[#40E0D0]",
  security: "bg-rose-300",
  performance: "bg-teal-200",
  ui: "bg-amber-200",
  infra: "bg-sky-200",
  ai: "bg-violet-200",
};

function formatShortDate(iso: string, locale: "en" | "ar"): string {
  try {
    return new Date(iso).toLocaleDateString(locale === "ar" ? "ar-SA" : "en-US", {
      month: "short",
      day: "numeric",
    });
  } catch {
    return iso.slice(5, 10);
  }
}

export default function CommitStoryShowcase({
  data,
  isActive = true,
  onOpenTechStack,
}: {
  data: StoriesPayload;
  isActive?: boolean;
  onOpenTechStack?: () => void;
}) {
  const { t, locale, isRTL } = useLocale();
  const cs = t.commitStories;

  const hasStories = data.stories.length > 0;
  const hasAnyArt =
    Boolean(data.hero?.image_url) || data.stories.some((s) => Boolean(s.image_url));

  // Primary visual mode: Living Interactive Panoramic Mural in Three.js (Kinetic 3D Sculptures kept as toggle)
  const [viewMode, setViewMode] = useState<"art" | "3d">(hasAnyArt ? "art" : "3d");
  const [selectedHeroId, setSelectedHeroId] = useState<string | null>(data.hero?.id ?? null);
  const [focusedStoryId, setFocusedStoryId] = useState<string | null>(null);
  const [hoveredRepo, setHoveredRepo] = useState<string | null>(null);

  const pillRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const activeHero = useMemo(() => {
    if (selectedHeroId) {
      const match = data.heroes.find((h) => h.id === selectedHeroId);
      if (match) return match;
    }
    return data.hero ?? data.heroes[0] ?? null;
  }, [data.hero, data.heroes, selectedHeroId]);

  const focusedIndex = useMemo(
    () => (focusedStoryId ? data.stories.findIndex((s) => s.id === focusedStoryId) : -1),
    [data.stories, focusedStoryId]
  );

  const focusedStory: CommitStory | null =
    focusedIndex >= 0 ? data.stories[focusedIndex] : null;

  const repoGroups = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of data.stories) {
      if (!map.has(s.repo_name)) map.set(s.repo_name, s.id);
    }
    return [...map.entries()];
  }, [data.stories]);

  const fallbackHeroUrl =
    activeHero?.image_url ||
    data.stories.find((s) => Boolean(s.image_url))?.image_url ||
    null;

  // Step through: All (-1) -> 0 -> 1 -> ... -> N-1
  const stepChapter = (dir: -1 | 1) => {
    if (!hasStories) return;
    if (focusedIndex === -1) {
      setFocusedStoryId(
        dir === 1 ? data.stories[0].id : data.stories[data.stories.length - 1].id
      );
      return;
    }
    const next = focusedIndex + dir;
    if (next < 0 || next >= data.stories.length) {
      setFocusedStoryId(null);
    } else {
      setFocusedStoryId(data.stories[next].id);
    }
  };

  // Effortless ArrowLeft / ArrowRight / Escape keyboard stepping
  useEffect(() => {
    if (!isActive || !hasStories) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        stepChapter(isRTL ? -1 : 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepChapter(isRTL ? 1 : -1);
      } else if (e.key === "Escape" && focusedStoryId) {
        setFocusedStoryId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  // Auto-center active pill in bottom strip
  useEffect(() => {
    const key = focusedStoryId ?? "__all__";
    const el = pillRefs.current.get(key);
    el?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [focusedStoryId]);

  const fadeMaskStyle = isRTL
    ? {
        maskImage: "linear-gradient(to left, black 0%, black 92%, transparent 100%)",
        WebkitMaskImage: "linear-gradient(to left, black 0%, black 92%, transparent 100%)",
      }
    : {
        maskImage: "linear-gradient(to right, black 0%, black 92%, transparent 100%)",
        WebkitMaskImage: "linear-gradient(to right, black 0%, black 92%, transparent 100%)",
      };

  const activeImageUrl = focusedStory
    ? focusedStory.image_url || fallbackHeroUrl
    : fallbackHeroUrl;

  const isUsingFallback = Boolean(focusedStory && !focusedStory.image_url && fallbackHeroUrl);

  return (
    <div className="w-full h-full flex flex-col">
      {/* CENTER STAGE: Clean Editorial Split on Sunlit Teal + Turquoise */}
      <div
        className={`flex-1 min-h-0 flex flex-col lg:flex-row items-stretch px-5 md:px-10 gap-4 lg:gap-8 ${
          isRTL ? "lg:flex-row-reverse" : ""
        }`}
      >
        {/* Left Editorial Column — Instant Clarity in < 2 Seconds */}
        <div
          className={`flex-none lg:w-[370px] xl:w-[415px] flex flex-col justify-center py-3 lg:py-6 z-10 ${
            isRTL ? "text-right" : "text-left"
          }`}
        >
          {focusedStory ? (
            <div className="space-y-3 animate-in fade-in duration-300">
              <div
                className={`flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#FDF4E3]/80 ${
                  isRTL ? "justify-end" : ""
                }`}
              >
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0E8B85]/80 border border-[#40E0D0]/30 text-[#FFB703] uppercase">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      CATEGORY_DOT[focusedStory.category] || "bg-[#FFB703]"
                    }`}
                  />
                  {focusedStory.category}
                </span>
                <span className="inline-flex items-center gap-1">
                  {focusedStory.is_private ? (
                    <Lock className="w-3 h-3 text-[#FFB703]" />
                  ) : (
                    <GitCommitHorizontal className="w-3 h-3 text-[#40E0D0]" />
                  )}
                  {focusedStory.repo_name}
                </span>
                <span className="opacity-65">
                  · {formatShortDate(focusedStory.committed_at, locale)}
                </span>
              </div>

              <h2
                className={`text-2xl md:text-3xl font-bold text-[#FDF4E3] leading-tight ${
                  isRTL ? "font-arabic" : "serif"
                }`}
              >
                {focusedStory.title}
              </h2>

              <p className="text-sm text-[#FDF4E3]/85 leading-relaxed">
                {focusedStory.explanation}
              </p>

              {/* Diff Stats & Direct GitHub Link */}
              <div
                className={`flex flex-wrap items-center gap-4 pt-1 text-xs font-mono ${
                  isRTL ? "justify-end" : ""
                }`}
              >
                <span className="text-[#FDF4E3]/65">
                  {focusedStory.diff_stats?.files ?? 0} files
                </span>
                <span className="text-[#40E0D0]">
                  +{focusedStory.diff_stats?.additions ?? 0}
                </span>
                <span className="text-rose-200">
                  -{focusedStory.diff_stats?.deletions ?? 0}
                </span>

                {!focusedStory.is_private && focusedStory.commit_url && (
                  <a
                    href={focusedStory.commit_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#FFB703] hover:underline"
                  >
                    <span>{cs.viewCommit}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3 animate-in fade-in duration-300">
              <div
                className={`inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-[#FFB703] font-mono ${
                  isRTL ? "flex-row-reverse" : ""
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{cs.eyebrow}</span>
              </div>

              <h2
                className={`text-2xl md:text-4xl font-bold text-[#FDF4E3] leading-tight ${
                  isRTL ? "font-arabic" : "serif"
                }`}
              >
                {cs.title}
              </h2>

              <p className="text-sm md:text-base text-[#FDF4E3]/82 leading-relaxed">
                {cs.subtitle}
              </p>

              {/* Interactive Repo Chips */}
              {hasStories && (
                <div
                  className={`flex flex-wrap items-center gap-2 pt-1 ${
                    isRTL ? "justify-end" : ""
                  }`}
                >
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-mono bg-[#0E8B85]/80 text-[#FFB703] border border-[#40E0D0]/30">
                    {data.totalStories} {cs.totalCount}
                  </span>
                  {repoGroups.slice(0, 5).map(([repo, latestId]) => (
                    <button
                      key={repo}
                      type="button"
                      onClick={() => setFocusedStoryId(latestId)}
                      onMouseEnter={() => setHoveredRepo(repo)}
                      onMouseLeave={() => setHoveredRepo(null)}
                      className="px-2.5 py-1 rounded-full text-[11px] font-mono bg-[#0E8B85]/55 text-[#FDF4E3]/90 border border-[#40E0D0]/20 hover:border-[#40E0D0] hover:text-[#40E0D0] transition-colors cursor-pointer"
                    >
                      {repo}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Quiet ← 1 / 7 → Stepper + Optional Volume Switcher */}
          {hasStories && (
            <div
              className={`mt-5 flex flex-wrap items-center gap-2 text-xs font-mono text-[#FDF4E3]/75 ${
                isRTL ? "flex-row-reverse justify-end" : ""
              }`}
            >
              <button
                type="button"
                onClick={() => stepChapter(-1)}
                aria-label="Previous chapter"
                className="p-1.5 rounded-lg border border-[#40E0D0]/25 bg-[#0E8B85]/60 hover:border-[#40E0D0] hover:text-[#40E0D0] transition-colors cursor-pointer"
              >
                <ChevronLeft className={`w-3.5 h-3.5 ${isRTL ? "rotate-180" : ""}`} />
              </button>
              <span className="min-w-[4.5rem] text-center text-[11px]">
                {focusedIndex === -1
                  ? `${cs.universeView}`
                  : `${focusedIndex + 1} / ${data.stories.length}`}
              </span>
              <button
                type="button"
                onClick={() => stepChapter(1)}
                aria-label="Next chapter"
                className="p-1.5 rounded-lg border border-[#40E0D0]/25 bg-[#0E8B85]/60 hover:border-[#40E0D0] hover:text-[#40E0D0] transition-colors cursor-pointer"
              >
                <ChevronRight className={`w-3.5 h-3.5 ${isRTL ? "rotate-180" : ""}`} />
              </button>

              {data.heroes.length > 1 && viewMode === "art" && (
                <div className="flex items-center gap-1 ml-2">
                  {data.heroes.slice(0, 4).map((vol) => {
                    const isCur = activeHero?.id === vol.id;
                    return (
                      <button
                        key={vol.id}
                        type="button"
                        onClick={() => {
                          setSelectedHeroId(vol.id);
                          setFocusedStoryId(null);
                        }}
                        className={`px-2 py-1 rounded-md text-[10px] border transition-colors cursor-pointer ${
                          isCur
                            ? "bg-[#40E0D0]/20 border-[#40E0D0] text-[#40E0D0]"
                            : "bg-[#0E8B85]/40 border-[#40E0D0]/20 text-[#FDF4E3]/70 hover:border-[#40E0D0]/60"
                        }`}
                      >
                        {vol.volume_label || `Vol. ${vol.version}`}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right / Center Visual Stage — Living Interactive Panoramic Mural (Three.js Camera Tour) */}
        <div className="flex-1 min-h-[260px] relative">
          {viewMode === "art" && fallbackHeroUrl ? (
            <LivingMuralCanvas
              muralUrl={fallbackHeroUrl}
              stories={data.stories}
              beacons={activeHero?.beacons}
              focusedStoryId={focusedStoryId}
              hoveredRepo={hoveredRepo}
              onSelectStory={(id) => setFocusedStoryId(id)}
              isActive={isActive}
            />
          ) : hasStories ? (
            <CommitUniverseCanvas
              stories={data.stories}
              focusedStoryId={focusedStoryId}
              hoveredRepo={hoveredRepo}
              onSelectStory={(id) => setFocusedStoryId(id)}
              isActive={isActive}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-sm font-mono text-[#FDF4E3]/65">
              {cs.emptyTitle}
            </div>
          )}
        </div>
      </div>

      {/* MINIMAL BOTTOM BAR — Light Sunlit Teal + Turquoise Accents */}
      <div className="flex-none border-t border-[#40E0D0]/20 bg-[#0B7A75]/75 backdrop-blur-md px-4 md:px-8 py-3">
        <div
          className={`flex items-center gap-2.5 ${
            isRTL ? "flex-row-reverse" : ""
          }`}
        >
          <div
            className="flex-1 min-w-0 overflow-x-auto no-scrollbar pr-6"
            style={fadeMaskStyle}
          >
            <div className="flex items-center gap-1.5 w-max">
              <button
                ref={(el) => {
                  if (el) pillRefs.current.set("__all__", el);
                  else pillRefs.current.delete("__all__");
                }}
                type="button"
                onClick={() => setFocusedStoryId(null)}
                className={`px-3.5 py-2 rounded-lg text-xs font-mono border transition-colors cursor-pointer shrink-0 ${
                  focusedStoryId === null
                    ? "bg-[#40E0D0] text-[#054A47] border-[#40E0D0] font-semibold"
                    : "bg-[#0E8B85]/65 text-[#FDF4E3]/90 border-[#40E0D0]/25 hover:border-[#40E0D0]"
                }`}
              >
                {cs.universeView} ({data.stories.length})
              </button>

              {data.stories.map((story) => {
                const isSelected = focusedStoryId === story.id;
                return (
                  <button
                    key={story.id}
                    ref={(el) => {
                      if (el) pillRefs.current.set(story.id, el);
                      else pillRefs.current.delete(story.id);
                    }}
                    type="button"
                    onClick={() => setFocusedStoryId(story.id)}
                    onMouseEnter={() => setHoveredRepo(story.repo_name)}
                    onMouseLeave={() => setHoveredRepo(null)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-left transition-colors cursor-pointer max-w-[210px] shrink-0 ${
                      isSelected
                        ? "bg-[#0E8B85] border-[#40E0D0] text-[#FDF4E3]"
                        : "bg-[#0E8B85]/45 border-[#40E0D0]/18 text-[#FDF4E3]/82 hover:bg-[#0E8B85]/80 hover:border-[#40E0D0]/45"
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        CATEGORY_DOT[story.category] || "bg-[#FFB703]"
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate leading-tight">
                        {story.title}
                      </div>
                      <div className="text-[10px] font-mono text-[#FDF4E3]/65 truncate">
                        {story.repo_name} · {formatShortDate(story.committed_at, locale)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="shrink-0 flex items-center gap-1.5">
            {hasAnyArt && (
              <button
                type="button"
                onClick={() => setViewMode((m) => (m === "art" ? "3d" : "art"))}
                title={viewMode === "art" ? cs.mode3d : cs.modeArt}
                className="p-2 rounded-lg border border-[#40E0D0]/25 bg-[#0E8B85]/70 text-[#FDF4E3]/85 hover:border-[#40E0D0] hover:text-[#40E0D0] transition-colors cursor-pointer"
              >
                {viewMode === "art" ? (
                  <Box className="w-4 h-4" />
                ) : (
                  <ImageIcon className="w-4 h-4" />
                )}
              </button>
            )}

            {onOpenTechStack && (
              <button
                type="button"
                onClick={onOpenTechStack}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#40E0D0]/25 bg-[#0E8B85]/80 hover:bg-[#0E8B85] hover:border-[#40E0D0] text-xs font-mono text-[#FDF4E3] transition-colors cursor-pointer"
              >
                <Code2 className="w-3.5 h-3.5 text-[#FFB703]" />
                <span className="hidden sm:inline">
                  {locale === "ar" ? "التقنيات" : "Tech Stack"}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
