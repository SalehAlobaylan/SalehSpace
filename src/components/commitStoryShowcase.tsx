"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  ChevronLeft,
  ChevronRight,
  Code2,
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
import {
  formatClippingsSummary,
  formatProjectName,
  formatVolumeLabel,
} from "@/lib/clippingDisplay";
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
  const storyTitle = (s: CommitStory) =>
    locale === "ar" && s.title_ar ? s.title_ar : s.title;
  const storyExplanation = (s: CommitStory) =>
    locale === "ar" && s.explanation_ar ? s.explanation_ar : s.explanation;

  const hasStories = data.stories.length > 0;
  const hasAnyArt =
    Boolean(data.hero?.image_url) || data.stories.some((s) => Boolean(s.image_url));

  const [viewMode, setViewMode] = useState<"art" | "3d">(hasAnyArt ? "art" : "3d");
  const [selectedHeroId, setSelectedHeroId] = useState<string | null>(data.hero?.id ?? null);
  const [focusedStoryId, setFocusedStoryId] = useState<string | null>(null);
  const [hoveredRepo, setHoveredRepo] = useState<string | null>(null);
  const [hasInteracted, setHasInteracted] = useState(false);

  const pillStripRef = useRef<HTMLDivElement | null>(null);
  const pillRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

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
    const map = new Map<
      string,
      {
        latestId: string;
        label: string;
        tagline: string | null;
        count: number;
        category: StoryCategory;
      }
    >();
    for (const s of data.stories) {
      const existing = map.get(s.repo_name);
      const tagline =
        locale === "ar"
          ? s.project_tagline_ar || s.project_tagline || null
          : s.project_tagline || null;
      if (!existing) {
        map.set(s.repo_name, {
          latestId: s.id,
          label: formatProjectName(s, locale),
          tagline,
          count: 1,
          category: s.category,
        });
      } else {
        existing.count += 1;
        if (!existing.tagline && tagline) existing.tagline = tagline;
      }
    }
    return [...map.entries()];
  }, [data.stories, locale]);

  const fallbackHeroUrl =
    activeHero?.image_url ||
    data.stories.find((s) => Boolean(s.image_url))?.image_url ||
    null;

  const selectChapter = (id: string | null) => {
    setHasInteracted(true);
    setFocusedStoryId(id);
  };

  // Step through: All (-1) -> 0 -> 1 -> ... -> N-1
  const stepChapter = (dir: -1 | 1) => {
    if (!hasStories) return;
    setHasInteracted(true);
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

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const t0 = e.touches[0];
    if (!t0) return;
    touchStartRef.current = { x: t0.clientX, y: t0.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || !hasStories) return;
    const t0 = e.changedTouches[0];
    if (!t0) return;
    const dx = t0.clientX - start.x;
    const dy = t0.clientY - start.y;
    if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      const swipeLeft = dx < 0;
      stepChapter(isRTL ? (swipeLeft ? -1 : 1) : swipeLeft ? 1 : -1);
    }
  };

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
      } else if (e.key === "Escape") {
        if (focusedStoryId) setFocusedStoryId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  // Scroll ONLY the horizontal pill strip itself — never scrollIntoView(),
  // which walks up the DOM and programmatically shifts outer overflow-hidden containers.
  useEffect(() => {
    const container = pillStripRef.current;
    const key = focusedStoryId ?? "__all__";
    const el = pillRefs.current.get(key);
    if (!container || !el || container.clientWidth === 0) return;
    const cRect = container.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    const delta = eRect.left + eRect.width / 2 - (cRect.left + cRect.width / 2);
    if (Math.abs(delta) > 4) {
      container.scrollBy({ left: delta, behavior: "smooth" });
    }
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

  return (
    <div className="w-full h-full flex flex-col overflow-x-clip">
      {/* CENTER STAGE: Half-Screen Art-First Flow on Mobile (<lg), Editorial Split on Desktop (lg+) */}
      <div
        className={`flex-1 min-h-0 flex flex-col lg:flex-row items-stretch px-3 md:px-10 pt-2 lg:pt-0 gap-2.5 lg:gap-8 ${
          isRTL ? "lg:flex-row-reverse" : ""
        }`}
      >
        {/* Editorial Column — Swipeable Story Card Below Mural on Mobile, Left on Desktop */}
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className={`flex-1 min-h-0 overflow-y-auto no-scrollbar lg:overflow-visible lg:flex-none lg:w-[370px] xl:w-[415px] flex flex-col justify-start lg:justify-center py-1 px-1 lg:px-0 lg:py-6 z-10 ${
            isRTL ? "text-right" : "text-left"
          }`}
        >
          {focusedStory ? (
            <div className="space-y-4 animate-in fade-in duration-300">
              {/* Prominent Project Identity Block */}
              <div className="border-b border-[#FDF4E3]/15 pb-3 space-y-1.5">
                <div
                  className={`flex items-center justify-between gap-3 ${
                    isRTL ? "flex-row-reverse" : ""
                  }`}
                >
                  <div
                    className={`inline-flex items-center gap-2 ${
                      isRTL ? "flex-row-reverse" : ""
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        CATEGORY_DOT[focusedStory.category] || "bg-[#FFB703]"
                      }`}
                    />
                    <span
                      className={`text-sm sm:text-base font-bold tracking-wide text-[#FFB703] ${
                        isRTL ? "font-arabic tracking-normal" : "uppercase"
                      }`}
                    >
                      {formatProjectName(focusedStory, locale)}
                    </span>
                    {focusedStory.is_private && (
                      <Lock className="w-3.5 h-3.5 text-[#FFB703]/80" />
                    )}
                  </div>
                  <span
                    className={`text-[11px] text-[#FDF4E3]/60 shrink-0 ${
                      isRTL ? "font-arabic" : "font-mono"
                    }`}
                  >
                    {formatShortDate(focusedStory.committed_at, locale)}
                  </span>
                </div>

                {(locale === "ar"
                  ? focusedStory.project_tagline_ar || focusedStory.project_tagline
                  : focusedStory.project_tagline) && (
                  <p
                    className={`text-xs text-[#FDF4E3]/72 leading-relaxed ${
                      isRTL ? "font-arabic" : ""
                    }`}
                  >
                    {locale === "ar"
                      ? focusedStory.project_tagline_ar || focusedStory.project_tagline
                      : focusedStory.project_tagline}
                  </p>
                )}
              </div>

              {/* Editorial Story Headline & Narrative */}
              <div className="space-y-2.5">
                <h2
                  className={`text-xl sm:text-2xl md:text-[28px] font-bold text-[#FDF4E3] leading-snug ${
                    isRTL ? "font-arabic" : "serif"
                  }`}
                >
                  {storyTitle(focusedStory)}
                </h2>

                <p
                  className={`text-xs sm:text-sm text-[#FDF4E3]/85 leading-relaxed ${
                    isRTL ? "font-arabic" : ""
                  }`}
                >
                  {storyExplanation(focusedStory)}
                </p>
              </div>

              {/* Scannable Highlights — Concrete Takeaways Instead of Raw Diff Stats */}
              {((locale === "ar"
                ? focusedStory.highlights_ar
                : focusedStory.highlights) || []).length > 0 && (
                <ul className="pt-1 space-y-2">
                  {(locale === "ar" && focusedStory.highlights_ar.length > 0
                    ? focusedStory.highlights_ar
                    : focusedStory.highlights
                  ).map((item, idx) => (
                    <li
                      key={idx}
                      className={`flex items-start gap-2.5 text-xs sm:text-[13px] text-[#FDF4E3]/90 leading-snug ${
                        isRTL ? "flex-row-reverse font-arabic" : ""
                      }`}
                    >
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#40E0D0] shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <div className="space-y-3.5 lg:space-y-4 animate-in fade-in duration-300">
              {/* Eyebrow + Localized Editorial Issue Switcher */}
              <div
                className={`flex items-center justify-between gap-2 ${
                  isRTL ? "flex-row-reverse" : ""
                }`}
              >
                <span
                  className={`inline-flex items-center gap-1.5 text-[10px] lg:text-[11px] text-[#FFB703] ${
                    isRTL
                      ? "flex-row-reverse font-arabic text-xs"
                      : "uppercase tracking-[0.2em] font-mono"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>{cs.eyebrow}</span>
                </span>

                {data.heroes.length > 1 && viewMode === "art" && (
                  <div
                    className={`inline-flex items-center gap-1 rounded-full bg-[#096B67]/80 border border-[#40E0D0]/20 p-0.5 ${
                      isRTL ? "flex-row-reverse" : ""
                    }`}
                  >
                    {data.heroes.slice(0, 4).map((vol) => {
                      const isCur = activeHero?.id === vol.id;
                      return (
                        <button
                          key={vol.id}
                          type="button"
                          onClick={() => {
                            setHasInteracted(true);
                            setSelectedHeroId(vol.id);
                            setFocusedStoryId(null);
                          }}
                          className={`px-2.5 py-0.5 rounded-full text-[10px] transition-colors cursor-pointer ${
                            isRTL ? "font-arabic" : "font-mono"
                          } ${
                            isCur
                              ? "bg-[#40E0D0] text-[#054A47] font-semibold"
                              : "text-[#FDF4E3]/70 hover:text-[#FDF4E3]"
                          }`}
                        >
                          {formatVolumeLabel(vol.volume_label, vol.version, locale)}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Hero Title + Subtitle */}
              <div className="space-y-2">
                <h2
                  className={`text-2xl sm:text-3xl md:text-4xl font-bold text-[#FDF4E3] leading-tight ${
                    isRTL ? "font-arabic" : "serif"
                  }`}
                >
                  {cs.title}
                </h2>

                <p
                  className={`text-xs sm:text-sm md:text-[15px] text-[#FDF4E3]/82 leading-relaxed ${
                    isRTL ? "font-arabic" : ""
                  }`}
                >
                  {cs.subtitle}
                </p>
              </div>

              {/* Minimal Project Links + Quiet Count */}
              {hasStories && (
                <div className="space-y-2.5 pt-1">
                  <div
                    className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 ${
                      isRTL ? "flex-row-reverse" : ""
                    }`}
                  >
                    {repoGroups.slice(0, 5).map(([repo, group]) => (
                      <button
                        key={repo}
                        type="button"
                        onClick={() => selectChapter(group.latestId)}
                        onMouseEnter={() => setHoveredRepo(repo)}
                        onMouseLeave={() => setHoveredRepo(null)}
                        className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#FDF4E3]/90 hover:text-[#FFB703] transition-colors cursor-pointer ${
                          isRTL ? "flex-row-reverse font-arabic" : ""
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            CATEGORY_DOT[group.category] || "bg-[#FFB703]"
                          }`}
                        />
                        <span>{group.label}</span>
                      </button>
                    ))}
                  </div>

                  <p
                    className={`text-[11px] text-[#FDF4E3]/55 ${
                      isRTL ? "font-arabic" : "font-mono"
                    }`}
                  >
                    {formatClippingsSummary(data.totalStories, repoGroups.length, locale)}
                  </p>
                </div>
              )}

              {/* Quiet Self-Hiding Micro-Guide (vanishes once visitor interacts) */}
              {!hasInteracted && hasStories && (
                <p
                  className={`pt-0.5 text-[11px] text-[#FDF4E3]/70 flex items-center gap-1.5 ${
                    isRTL ? "flex-row-reverse font-arabic" : "font-mono"
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#40E0D0] animate-pulse shrink-0" />
                  <span className="lg:hidden">
                    {locale === "ar"
                      ? "اسحب اللوحة · اضغط على أي نقطة مضيئة"
                      : "Drag canvas · Tap any glowing beacon"}
                  </span>
                  <span className="hidden lg:inline">
                    {locale === "ar"
                      ? "اضغط على أي مشروع أو نقطة مضيئة للاستكشاف"
                      : "Click any project or glowing beacon to explore"}
                  </span>
                </p>
              )}
            </div>
          )}
        </div>

        {/* Visual Stage — True 50% Mobile Canvas (h-[50dvh]), Right Stage on Desktop (lg+) */}
        <div className="order-first lg:order-none flex-none w-full h-[50dvh] min-h-[285px] max-h-[455px] lg:h-full lg:max-h-none lg:flex-1 lg:min-h-[260px] relative">
          {viewMode === "art" && fallbackHeroUrl ? (
            <LivingMuralCanvas
              muralUrl={fallbackHeroUrl}
              stories={data.stories}
              beacons={activeHero?.beacons}
              focusedStoryId={focusedStoryId}
              hoveredRepo={hoveredRepo}
              onSelectStory={(id) => selectChapter(id)}
              onStepStory={(dir) => stepChapter(dir)}
              locale={locale}
              isRTL={isRTL}
              isActive={isActive}
            />
          ) : hasStories ? (
            <CommitUniverseCanvas
              stories={data.stories}
              focusedStoryId={focusedStoryId}
              hoveredRepo={hoveredRepo}
              onSelectStory={(id) => selectChapter(id)}
              isActive={isActive}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-sm font-mono text-[#FDF4E3]/65">
              {cs.emptyTitle}
            </div>
          )}
        </div>
      </div>

      {/* UNIFIED EDITORIAL BOTTOM DOCK */}
      <div className="flex-none border-t border-[#40E0D0]/20 bg-[#0B7A75]/82 backdrop-blur-md px-3 md:px-8 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {/* MOBILE DOCK (< md): Clean 1-Thumb Stepper + Minimalist Dot Pagination + Icons */}
        <div
          className={`flex md:hidden items-center justify-between gap-2 ${
            isRTL ? "flex-row-reverse" : ""
          }`}
        >
          {/* Thumb Stepper */}
          <div className={`flex items-center gap-1 shrink-0 ${isRTL ? "flex-row-reverse" : ""}`}>
            <button
              type="button"
              onClick={() => stepChapter(-1)}
              aria-label="Previous clipping"
              className="p-2 rounded-lg border border-[#40E0D0]/25 bg-[#0E8B85]/65 text-[#FDF4E3] active:scale-95 transition cursor-pointer"
            >
              <ChevronLeft className={`w-4 h-4 ${isRTL ? "rotate-180" : ""}`} />
            </button>
            <button
              type="button"
              onClick={() => stepChapter(1)}
              aria-label="Next clipping"
              className="p-2 rounded-lg border border-[#40E0D0]/25 bg-[#0E8B85]/65 text-[#FDF4E3] active:scale-95 transition cursor-pointer"
            >
              <ChevronRight className={`w-4 h-4 ${isRTL ? "rotate-180" : ""}`} />
            </button>
          </div>

          {/* Minimalist Dot Pagination (Overview + Stories) */}
          {hasStories && (
            <div className="flex-1 min-w-0 flex items-center justify-center overflow-x-auto no-scrollbar">
              <div
                className={`flex items-center ${isRTL ? "flex-row-reverse" : ""}`}
              >
                <button
                  type="button"
                  onClick={() => selectChapter(null)}
                  aria-label={cs.universeView}
                  className="p-1.5 flex items-center justify-center cursor-pointer"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-all duration-300 ${
                      focusedStoryId === null
                        ? "w-4 bg-[#40E0D0]"
                        : "w-1.5 bg-[#FDF4E3]/30"
                    }`}
                  />
                </button>
                {data.stories.map((story, idx) => {
                  const isSelected = focusedStoryId === story.id;
                  return (
                    <button
                      key={story.id}
                      type="button"
                      onClick={() => selectChapter(story.id)}
                      aria-label={`${idx + 1}: ${storyTitle(story)}`}
                      className="p-1.5 flex items-center justify-center cursor-pointer"
                    >
                      <span
                        className={`block h-1.5 rounded-full transition-all duration-300 ${
                          isSelected
                            ? `w-5 ${CATEGORY_DOT[story.category] || "bg-[#FFB703]"}`
                            : "w-1.5 bg-[#FDF4E3]/35"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Compact Mode & Tech Stack Icons */}
          <div className="flex items-center gap-1.5 shrink-0">
            {hasAnyArt && (
              <button
                type="button"
                onClick={() => setViewMode((m) => (m === "art" ? "3d" : "art"))}
                title={viewMode === "art" ? cs.mode3d : cs.modeArt}
                className="p-2 rounded-lg border border-[#40E0D0]/25 bg-[#0E8B85]/70 text-[#FDF4E3]/90 active:scale-95 transition cursor-pointer"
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
                aria-label="Tech Stack"
                className="p-2 rounded-lg border border-[#40E0D0]/25 bg-[#0E8B85]/70 text-[#FFB703] active:scale-95 transition cursor-pointer"
              >
                <Code2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* DESKTOP DOCK (md+): Feather-Light Single-Line Editorial Timeline */}
        <div
          className={`hidden md:flex items-center gap-2.5 ${
            isRTL ? "flex-row-reverse" : ""
          }`}
        >
          {/* Compact Stepper Arrows */}
          {hasStories && (
            <div className={`flex items-center gap-1 shrink-0 ${isRTL ? "flex-row-reverse" : ""}`}>
              <button
                type="button"
                onClick={() => stepChapter(-1)}
                aria-label="Previous clipping"
                className="p-1.5 rounded-lg border border-[#40E0D0]/20 bg-[#0E8B85]/45 text-[#FDF4E3]/80 hover:border-[#40E0D0] hover:text-[#40E0D0] transition cursor-pointer"
              >
                <ChevronLeft className={`w-3.5 h-3.5 ${isRTL ? "rotate-180" : ""}`} />
              </button>
              <button
                type="button"
                onClick={() => stepChapter(1)}
                aria-label="Next clipping"
                className="p-1.5 rounded-lg border border-[#40E0D0]/20 bg-[#0E8B85]/45 text-[#FDF4E3]/80 hover:border-[#40E0D0] hover:text-[#40E0D0] transition cursor-pointer"
              >
                <ChevronRight className={`w-3.5 h-3.5 ${isRTL ? "rotate-180" : ""}`} />
              </button>
            </div>
          )}

          {/* Airy Single-Line Chapter Pills */}
          <div
            ref={pillStripRef}
            className="flex-1 min-w-0 overflow-x-auto no-scrollbar pr-5"
            style={fadeMaskStyle}
          >
            <div className="flex items-center gap-1.5 w-max">
              <button
                ref={(el) => {
                  if (el) pillRefs.current.set("__all__", el);
                  else pillRefs.current.delete("__all__");
                }}
                type="button"
                onClick={() => selectChapter(null)}
                className={`px-3 py-1.5 rounded-full text-xs font-mono border transition-colors cursor-pointer shrink-0 ${
                  focusedStoryId === null
                    ? "bg-[#40E0D0] text-[#054A47] border-[#40E0D0] font-semibold"
                    : "bg-[#0E8B85]/40 text-[#FDF4E3]/85 border-[#40E0D0]/20 hover:border-[#40E0D0]"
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
                    onClick={() => selectChapter(story.id)}
                    onMouseEnter={() => setHoveredRepo(story.repo_name)}
                    onMouseLeave={() => setHoveredRepo(null)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs transition-colors cursor-pointer max-w-[215px] shrink-0 ${
                      isSelected
                        ? "bg-[#0E8B85] border-[#40E0D0] text-[#FDF4E3] font-medium"
                        : "bg-transparent border-[#40E0D0]/15 text-[#FDF4E3]/75 hover:bg-[#0E8B85]/50 hover:border-[#40E0D0]/40 hover:text-[#FDF4E3]"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        CATEGORY_DOT[story.category] || "bg-[#FFB703]"
                      }`}
                    />
                    <span className={`truncate ${isRTL ? "font-arabic" : ""}`}>
                      {storyTitle(story)}
                    </span>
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
                className="p-2 rounded-lg border border-[#40E0D0]/20 bg-[#0E8B85]/50 text-[#FDF4E3]/85 hover:border-[#40E0D0] hover:text-[#40E0D0] transition-colors cursor-pointer"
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#40E0D0]/20 bg-[#0E8B85]/55 hover:bg-[#0E8B85] hover:border-[#40E0D0] text-xs font-mono text-[#FDF4E3] transition-colors cursor-pointer"
              >
                <Code2 className="w-3.5 h-3.5 text-[#FFB703]" />
                <span>{locale === "ar" ? "التقنيات" : "Tech Stack"}</span>
              </button>
            )}
          </div>
        </div>
      </div>


    </div>
  );
}
