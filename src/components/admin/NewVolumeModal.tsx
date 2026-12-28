"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Copy,
  ImagePlus,
  Layers,
  Loader2,
  Sparkles,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import type { CommitStory, HeroSnapshot, HeroStatus } from "@/lib/commitStoryTypes";

interface CandidateCritiqueItem {
  label: "A" | "B" | "C";
  conceptName: string;
  generated: boolean;
  isWinner: boolean;
  hasTextArtifacts: boolean;
  totalScore: number;
  scores: {
    landmarkSeparation: number;
    artifactCleanliness: number;
    zoomReadability: number;
    seriesContinuity: number;
  };
  verdict: string;
  error?: string;
}

interface AutoBuildResult {
  ok: true;
  hero: HeroSnapshot;
  storage: string;
  imageProvider: string;
  critiqueProvider: string;
  locatorProvider: string;
  normalizedCount: number;
  storyCount: number;
  beaconCount: number;
  winner: {
    label: "A" | "B" | "C";
    conceptName: string;
    verdict: string;
    totalScore: number;
  };
  candidates: CandidateCritiqueItem[];
}

interface NewVolumeModalProps {
  open: boolean;
  stories: CommitStory[];
  heroes: HeroSnapshot[];
  initialFile?: File | null;
  initialMode?: "auto" | "manual";
  onClose: () => void;
  onCreated: (hero: HeroSnapshot, storage: string, locatorProvider: string) => void;
}

const VIBE_PRESETS = [
  "Cinematic Anime Sky-Atelier (Studio Ghibli / Shinkai)",
  "Stylized 3D Isometric Indie Game Diorama",
  "Bold Digital Graphic-Novel Twilight Cutaway",
  "Crisp HD-2D Indie Pixel-Art Harbor Town",
  "Playful Animated-Feature Cartoon Invention Campus",
  "Mid-Century Modern Risograph & Screenprint World",
  "Botanical Glasshouse Conservatory (Ligne Claire)",
];

const STYLE_PREFIX = [
  "High-craft, joyful, optimistic visual storytelling with crisp silhouettes and intentional lighting — never generic blurry AI art, never dark or dystopian, and NO floating islands.",
  "Give this volume its own distinctive ART STYLE / MEDIUM, energy, and world pattern (not locked to ligne claire watercolor or desert palettes — explore anime, stylized 3D game diorama, bold digital concept art, HD-2D pixel art, cartoon, risograph, or painterly styles).",
  "Full-bleed 4:3 composition filling the full page edge-to-edge with ZERO border or margin.",
  "Strictly ZERO text, ZERO letters, ZERO numbers, ZERO labels, and ZERO watermarks.",
].join(" ");

function buildClientPrompt(selectedStories: CommitStory[], vibe: string): string {
  const vibeLine = vibe.trim()
    ? `World Setting & Vibe: ${vibe.trim()}`
    : "World Setting & Vibe: Choose a fresh, distinctive architectural or natural setting (e.g., botanical glasshouse, Nordic harbor, alpine railway, architectural cutaway atelier, or twilight lantern pier) that differs from prior volumes.";
  const landmarks = selectedStories
    .map(
      (s, i) =>
        `${i + 1}. [${s.repo_name}] ${s.title} — ${s.hero_landmark || s.explanation}`
    )
    .join("\n");
  return `${STYLE_PREFIX}\n\n${vibeLine}\n\nWeave these real engineering creations naturally and playfully across distinct areas of the 4:3 scene so each one has breathing room:\n${landmarks}`;
}

export default function NewVolumeModal({
  open,
  stories,
  heroes,
  initialFile = null,
  initialMode = "auto",
  onClose,
  onCreated,
}: NewVolumeModalProps) {
  const nextVersion = (heroes[0]?.version || 0) + 1;

  // Stories already featured on ANY non-archived volume
  const featuredElsewhereIds = useMemo(() => {
    const set = new Set<string>();
    for (const h of heroes) {
      if (h.status === "archived") continue;
      for (const id of Object.keys(h.beacons || {})) {
        set.add(id);
      }
      for (const s of stories) {
        if (s.volume_id === h.id) set.add(s.id);
      }
    }
    return set;
  }, [heroes, stories]);

  const unassignedStories = useMemo(
    () =>
      stories.filter(
        (s) => !s.is_skipped && !featuredElsewhereIds.has(s.id)
      ),
    [stories, featuredElsewhereIds]
  );

  const [mode, setMode] = useState<"auto" | "manual">(initialMode);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [volumeLabel, setVolumeLabel] = useState(`Vol. ${nextVersion}`);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [vibe, setVibe] = useState("");
  const [customPrompt, setCustomPrompt] = useState("");
  const [promptEdited, setPromptEdited] = useState(false);
  const [copied, setCopied] = useState(false);

  // Manual upload state
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [autoLocate, setAutoLocate] = useState(true);
  const [initialStatus, setInitialStatus] = useState<HeroStatus>("draft");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // AI Auto-Build state
  const [autoCustomizeIds, setAutoCustomizeIds] = useState(false);
  const [autoResult, setAutoResult] = useState<AutoBuildResult | null>(null);

  // Reset state whenever the modal opens
  useEffect(() => {
    if (!open) return;
    const defaultPick =
      unassignedStories.length > 0
        ? unassignedStories.slice(0, 12).map((s) => s.id)
        : stories.filter((s) => !s.is_skipped).slice(0, 7).map((s) => s.id);
    setSelectedIds(defaultPick);
    setVolumeLabel(`Vol. ${nextVersion}`);
    setVibe("");
    setPromptEdited(false);
    setError(null);
    setAutoLocate(true);
    setInitialStatus("draft");
    setAutoCustomizeIds(false);
    setAutoResult(null);
    if (initialFile) {
      setFile(initialFile);
      setMode("manual");
      setStep(1);
    } else {
      setFile(null);
      setMode(initialMode);
      setStep(1);
    }
  }, [open, initialFile, initialMode, nextVersion, stories, unassignedStories]);

  // Manage object URL for preview
  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const selectedStories = useMemo(
    () => stories.filter((s) => selectedIds.includes(s.id)),
    [stories, selectedIds]
  );

  const generatedPrompt = useMemo(
    () => buildClientPrompt(selectedStories, vibe),
    [selectedStories, vibe]
  );

  const activePrompt = promptEdited ? customPrompt : generatedPrompt;

  if (!open) return null;

  const toggleStory = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleCopyPrompt = async () => {
    await navigator.clipboard.writeText(activePrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleAutoBuild = async () => {
    const targetIds = autoCustomizeIds
      ? selectedIds
      : unassignedStories.slice(0, 12).map((s) => s.id);

    if (targetIds.length === 0) {
      setError(
        "No unassigned clippings available. Switch on custom selection below or sync new commits first."
      );
      return;
    }

    setSubmitting(true);
    setError(null);
    setAutoResult(null);
    try {
      const res = await fetch("/api/admin/clippings/build-volume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          volumeLabel: volumeLabel.trim() || `Vol. ${nextVersion}`,
          customVibe: vibe.trim() || undefined,
          storyIds: autoCustomizeIds ? selectedIds : undefined,
          maxStories: 12,
          candidateCount: 3,
          normalizeMissingAr: true,
          status: "draft",
        }),
      });
      const json = (await res.json()) as Partial<AutoBuildResult> & {
        error?: string;
      };
      if (!res.ok || !json.hero) {
        throw new Error(json.error || "Automated volume build failed");
      }
      const typed = json as AutoBuildResult;
      setAutoResult(typed);
      onCreated(typed.hero, typed.storage, typed.locatorProvider);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Automated volume build failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleManualSubmit = async () => {
    if (!file) {
      setError("Please drop or select your mural image first.");
      return;
    }
    if (selectedIds.length === 0) {
      setError("Select at least 1 clipping for this Volume.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("volume_label", volumeLabel.trim() || `Vol. ${nextVersion}`);
      form.append("world_prompt", activePrompt);
      form.append("status", initialStatus);
      form.append("auto_locate", autoLocate ? "true" : "false");
      form.append("story_ids", JSON.stringify(selectedIds));

      const res = await fetch("/api/admin/clippings/upload", {
        method: "POST",
        body: form,
      });
      const json = (await res.json()) as {
        ok?: boolean;
        storage?: string;
        locatorProvider?: string;
        hero?: HeroSnapshot;
        error?: string;
      };
      if (!res.ok || !json.hero) {
        throw new Error(json.error || "Failed to create Volume");
      }
      onCreated(
        json.hero,
        json.storage || "storage",
        json.locatorProvider || "skipped"
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      dir="ltr"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#032E2C]/80 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[92dvh] rounded-2xl border border-[#40E0D0]/35 bg-gradient-to-br from-[#096E69] to-[#075B57] text-[#FDF4E3] shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#40E0D0]/20 bg-[#064E4B]/70 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#40E0D0]/15 border border-[#40E0D0]/40 flex items-center justify-center text-[#40E0D0] shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold serif leading-tight truncate">
                Build Next Volume
              </h2>
              <p className="text-[11px] font-mono text-[#FDF4E3]/65 truncate">
                {mode === "auto"
                  ? "1-tap server pipeline: 3 candidates · Vision critique · draft + beacons"
                  : "Manual 3-step upload wizard"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="p-2 rounded-lg border border-[#40E0D0]/20 hover:border-[#40E0D0] text-[#FDF4E3]/70 hover:text-[#FDF4E3] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-5 sm:px-6 py-2.5 bg-[#064E4B]/45 border-b border-[#40E0D0]/15 flex items-center gap-2">
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              setMode("auto");
              setError(null);
            }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-mono transition cursor-pointer ${
              mode === "auto"
                ? "bg-[#FFB703] text-[#054A47] font-semibold shadow-sm"
                : "bg-[#054A47]/65 text-[#FDF4E3]/70 border border-[#40E0D0]/15 hover:text-[#FDF4E3]"
            }`}
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>AI Auto-Build (1-Tap)</span>
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              setMode("manual");
              setError(null);
            }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-mono transition cursor-pointer ${
              mode === "manual"
                ? "bg-[#40E0D0] text-[#054A47] font-semibold shadow-sm"
                : "bg-[#054A47]/65 text-[#FDF4E3]/70 border border-[#40E0D0]/15 hover:text-[#FDF4E3]"
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Manual Upload</span>
          </button>
        </div>

        {/* AI AUTO-BUILD MODE */}
        {mode === "auto" ? (
          <>
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
              {autoResult ? (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-[#40E0D0]/45 bg-[#054A47]/80 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[#40E0D0] font-mono text-xs font-semibold">
                        <Award className="w-4 h-4 text-[#FFB703]" />
                        <span>
                          Draft Created: {autoResult.hero.volume_label} · Winner: Candidate{" "}
                          {autoResult.winner.label}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-[#40E0D0]/15 border border-[#40E0D0]/40 text-[10px] font-mono text-[#40E0D0]">
                        {autoResult.beaconCount}/{autoResult.storyCount} beacons pinned
                      </span>
                    </div>

                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={autoResult.hero.image_url}
                      alt={autoResult.hero.volume_label || "New draft mural"}
                      className="w-full aspect-[4/3] object-cover rounded-xl border border-[#FDF4E3]/25"
                    />

                    <p className="text-xs text-[#FDF4E3]/85 leading-relaxed">
                      <strong className="text-[#FFB703]">
                        {autoResult.winner.conceptName}:
                      </strong>{" "}
                      {autoResult.winner.verdict}
                    </p>
                  </div>

                  {/* 3-Candidate Critique Scorecard */}
                  <div className="space-y-2">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-[#FFB703]">
                      3-Candidate Vision Critique ({autoResult.critiqueProvider})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {autoResult.candidates.map((c) => (
                        <div
                          key={c.label}
                          className={`rounded-xl p-3 border text-xs space-y-1.5 ${
                            c.isWinner
                              ? "bg-[#0E8B85]/80 border-[#FFB703] shadow-md"
                              : "bg-[#054A47]/70 border-[#40E0D0]/15 opacity-80"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 font-mono">
                            <span className="font-bold text-[#FDF4E3]">
                              Candidate {c.label}
                            </span>
                            {c.isWinner ? (
                              <span className="px-1.5 py-0.5 rounded bg-[#FFB703] text-[#054A47] text-[10px] font-bold">
                                WINNER · {c.totalScore}
                              </span>
                            ) : c.generated ? (
                              <span className="text-[10px] text-[#FDF4E3]/65">
                                Score {c.totalScore}
                              </span>
                            ) : (
                              <span className="text-[10px] text-rose-300">Failed</span>
                            )}
                          </div>
                          <div className="text-[11px] font-medium text-[#40E0D0] truncate">
                            {c.conceptName}
                          </div>
                          <p className="text-[11px] text-[#FDF4E3]/75 leading-snug">
                            {c.error || c.verdict}
                          </p>
                          {c.hasTextArtifacts && (
                            <div className="text-[10px] font-mono text-rose-300">
                              Flagged: stray text detected
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* Ready Status Card */}
                  <div className="rounded-2xl border border-[#40E0D0]/30 bg-[#054A47]/75 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-mono uppercase tracking-wider text-[#FFB703]">
                          Unassigned Clippings Queue
                        </div>
                        <p className="text-xs text-[#FDF4E3]/75 mt-0.5">
                          Automatically excludes skipped commits and clippings already featured in earlier volumes.
                        </p>
                      </div>
                      <div className="px-3 py-1.5 rounded-xl bg-[#075B57] border border-[#40E0D0]/35 text-xs font-mono font-bold text-[#40E0D0]">
                        {unassignedStories.length} ready
                      </div>
                    </div>

                    {unassignedStories.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {unassignedStories.slice(0, 12).map((s) => (
                          <span
                            key={s.id}
                            className="px-2 py-1 rounded-lg bg-[#075B57] border border-[#40E0D0]/20 text-[11px] text-[#FDF4E3]/90 truncate max-w-[240px]"
                          >
                            {s.title}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="px-3 py-2.5 rounded-xl bg-[#FFB703]/12 border border-[#FFB703]/35 text-xs font-mono text-[#FFB703]">
                        No new unassigned clippings yet. Sync new GitHub commits first, or toggle custom selection below to pick specific clippings.
                      </div>
                    )}
                  </div>

                  {/* Volume Label & Optional World Vibe */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-mono uppercase tracking-wider text-[#FFB703] mb-1">
                        Volume Label
                      </label>
                      <input
                        type="text"
                        value={volumeLabel}
                        onChange={(e) => setVolumeLabel(e.target.value)}
                        placeholder={`Vol. ${nextVersion}`}
                        disabled={submitting}
                        className="w-full px-3 py-2.5 rounded-xl bg-[#054A47] border border-[#40E0D0]/25 text-xs text-[#FDF4E3] focus:outline-none focus:border-[#40E0D0]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono uppercase tracking-wider text-[#FFB703] mb-1">
                        Optional World Vibe (Candidate A)
                      </label>
                      <input
                        type="text"
                        value={vibe}
                        onChange={(e) => setVibe(e.target.value)}
                        placeholder="Leave blank for 3 curated architectural worlds"
                        disabled={submitting}
                        className="w-full px-3 py-2.5 rounded-xl bg-[#054A47] border border-[#40E0D0]/25 text-xs text-[#FDF4E3] placeholder:text-[#FDF4E3]/45 focus:outline-none focus:border-[#40E0D0]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {VIBE_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        disabled={submitting}
                        onClick={() => setVibe((cur) => (cur === preset ? "" : preset))}
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-mono transition cursor-pointer ${
                          vibe === preset
                            ? "bg-[#40E0D0]/20 border-[#40E0D0] text-[#40E0D0]"
                            : "border-dashed border-[#40E0D0]/30 bg-[#054A47]/60 text-[#FDF4E3]/75 hover:border-[#40E0D0]"
                        }`}
                      >
                        + {preset}
                      </button>
                    ))}
                  </div>

                  {/* Optional Custom Selection Override */}
                  <div className="pt-1">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setAutoCustomizeIds((v) => !v)}
                      className="text-xs font-mono text-[#40E0D0] hover:underline cursor-pointer"
                    >
                      {autoCustomizeIds
                        ? "Hide custom clipping picker (use unassigned queue)"
                        : "Customize which clippings to include →"}
                    </button>

                    {autoCustomizeIds && (
                      <div className="mt-2.5 space-y-1.5 max-h-[210px] overflow-y-auto pr-1">
                        {stories.map((story) => {
                          const checked = selectedIds.includes(story.id);
                          const alreadyFeatured = featuredElsewhereIds.has(story.id);
                          return (
                            <button
                              key={story.id}
                              type="button"
                              onClick={() => toggleStory(story.id)}
                              className={`w-full text-left px-3 py-2 rounded-xl border transition flex items-center gap-2.5 cursor-pointer ${
                                checked
                                  ? "bg-[#0E8B85]/80 border-[#40E0D0] text-[#FDF4E3]"
                                  : "bg-[#054A47]/70 border-[#40E0D0]/12 text-[#FDF4E3]/75 hover:border-[#40E0D0]/35"
                              }`}
                            >
                              <span
                                className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                  checked
                                    ? "bg-[#40E0D0] border-[#40E0D0] text-[#054A47]"
                                    : "border-[#FDF4E3]/30"
                                }`}
                              >
                                {checked && <Check className="w-3 h-3" />}
                              </span>
                              <span className="text-xs truncate flex-1">{story.title}</span>
                              <span className="text-[10px] font-mono text-[#FDF4E3]/55 shrink-0">
                                {story.is_skipped
                                  ? "skipped"
                                  : alreadyFeatured
                                    ? "earlier vol"
                                    : "new"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {submitting && (
                    <div className="rounded-2xl border border-[#FFB703]/40 bg-[#054A47]/90 p-4 flex items-center gap-3">
                      <Loader2 className="w-5 h-5 text-[#FFB703] animate-spin shrink-0" />
                      <div className="text-xs font-mono text-[#FDF4E3]/90 leading-relaxed">
                        Running 3-candidate pipeline on the server… generating 3 distinct 4:3 murals in parallel, scoring with Vision, uploading the winner to R2, and locating beacons (~20–35s).
                      </div>
                    </div>
                  )}
                </>
              )}

              {error && (
                <div className="px-3.5 py-2.5 rounded-xl bg-rose-400/15 border border-rose-300/40 text-xs font-mono text-rose-200">
                  {error}
                </div>
              )}
            </div>

            <div className="px-5 sm:px-6 py-4 border-t border-[#40E0D0]/20 bg-[#064E4B]/70 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="px-3.5 py-2 rounded-xl text-xs font-mono text-[#FDF4E3]/75 hover:text-[#FDF4E3] cursor-pointer"
              >
                {autoResult ? "Close" : "Cancel"}
              </button>

              {autoResult ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#40E0D0] text-[#054A47] font-semibold text-xs font-mono hover:opacity-90 cursor-pointer shadow-md"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Review Draft in Studio</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleAutoBuild}
                  disabled={
                    submitting ||
                    (!autoCustomizeIds && unassignedStories.length === 0) ||
                    (autoCustomizeIds && selectedIds.length === 0)
                  }
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FFB703] text-[#054A47] font-semibold text-xs font-mono hover:opacity-90 disabled:opacity-45 cursor-pointer shadow-md shadow-[#FFB703]/25"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Building {volumeLabel || `Vol. ${nextVersion}`}…</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>
                        Generate 3 Candidates &amp; Build Draft (
                        {autoCustomizeIds
                          ? selectedIds.length
                          : Math.min(unassignedStories.length, 12)}
                        )
                      </span>
                    </>
                  )}
                </button>
              )}
            </div>
          </>
        ) : (
          /* MANUAL UPLOAD MODE (3-Step Wizard) */
          <>
            <div className="px-5 sm:px-6 py-2.5 bg-[#064E4B]/30 border-b border-[#40E0D0]/15 flex items-center gap-2">
              {(
                [
                  { n: 1 as const, label: "1. Pick Clippings" },
                  { n: 2 as const, label: "2. Prompt" },
                  { n: 3 as const, label: "3. Upload & Pin" },
                ] as const
              ).map((s) => {
                const active = step === s.n;
                const done = step > s.n;
                return (
                  <button
                    key={s.n}
                    type="button"
                    onClick={() => setStep(s.n)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-mono transition cursor-pointer ${
                      active
                        ? "bg-[#40E0D0] text-[#054A47] font-semibold shadow-sm"
                        : done
                          ? "bg-[#0E8B85]/70 text-[#40E0D0] border border-[#40E0D0]/30"
                          : "bg-[#054A47]/65 text-[#FDF4E3]/60 border border-[#40E0D0]/10 hover:text-[#FDF4E3]"
                    }`}
                  >
                    {done && <CheckCircle2 className="w-3.5 h-3.5" />}
                    <span>{s.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
              {step === 1 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-mono uppercase tracking-wider text-[#FFB703] mb-1">
                        Volume Label
                      </label>
                      <input
                        type="text"
                        value={volumeLabel}
                        onChange={(e) => setVolumeLabel(e.target.value)}
                        placeholder={`Vol. ${nextVersion}`}
                        className="w-full px-3 py-2 rounded-xl bg-[#054A47] border border-[#40E0D0]/25 text-xs text-[#FDF4E3] focus:outline-none focus:border-[#40E0D0]"
                      />
                    </div>
                    <div className="flex flex-col justify-end">
                      <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#054A47]/80 border border-[#40E0D0]/20">
                        <span className="text-[11px] font-mono text-[#FDF4E3]/70">
                          Selected for mural
                        </span>
                        <span
                          className={`text-xs font-mono font-bold ${
                            selectedIds.length === 0
                              ? "text-rose-300"
                              : selectedIds.length <= 10
                                ? "text-[#40E0D0]"
                                : "text-[#FFB703]"
                          }`}
                        >
                          {selectedIds.length} clippings
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-mono text-[#FDF4E3]/70 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-[#40E0D0]" />
                      <span>Only checked clippings will be included in the prompt &amp; pins.</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedIds(unassignedStories.slice(0, 12).map((s) => s.id))
                        }
                        className="px-2.5 py-1 rounded-lg bg-[#054A47] border border-[#40E0D0]/25 text-[11px] font-mono text-[#40E0D0] hover:border-[#40E0D0] cursor-pointer"
                      >
                        New / Unassigned ({unassignedStories.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedIds([])}
                        className="px-2 py-1 rounded-lg bg-[#054A47] border border-[#FDF4E3]/15 text-[11px] font-mono text-[#FDF4E3]/60 hover:text-[#FDF4E3] cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5 max-h-[290px] overflow-y-auto pr-1">
                    {stories.map((story) => {
                      const checked = selectedIds.includes(story.id);
                      const alreadyFeatured = featuredElsewhereIds.has(story.id);
                      return (
                        <button
                          key={story.id}
                          type="button"
                          onClick={() => toggleStory(story.id)}
                          className={`w-full text-left px-3 py-2.5 rounded-xl border transition flex items-center gap-3 cursor-pointer ${
                            checked
                              ? "bg-[#0E8B85]/80 border-[#40E0D0] text-[#FDF4E3]"
                              : "bg-[#054A47]/70 border-[#40E0D0]/12 text-[#FDF4E3]/75 hover:border-[#40E0D0]/35"
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                              checked
                                ? "bg-[#40E0D0] border-[#40E0D0] text-[#054A47]"
                                : "border-[#FDF4E3]/30"
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5" />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-medium truncate">
                              {story.title}
                            </div>
                            <div className="text-[10px] font-mono text-[#FDF4E3]/60 flex items-center gap-2 mt-0.5">
                              <span>{story.repo_name}</span>
                              <span>·</span>
                              <span>{story.committed_at.slice(0, 10)}</span>
                              {story.is_skipped ? (
                                <span className="px-1.5 py-0.2 rounded bg-[#054A47] text-[#FDF4E3]/55">
                                  skipped
                                </span>
                              ) : alreadyFeatured ? (
                                <span className="px-1.5 py-0.2 rounded bg-[#054A47] text-[#FDF4E3]/55">
                                  in earlier volume
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.2 rounded bg-[#FFB703]/15 text-[#FFB703]">
                                  new
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-mono uppercase tracking-wider text-[#FFB703]">
                        Tailored Prompt for {selectedStories.length} Selected Clippings
                      </div>
                      <p className="text-xs text-[#FDF4E3]/70 mt-0.5">
                        Copy this into Gemini or ChatGPT to generate your 4:3 mural, then upload in Step 3.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyPrompt}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#40E0D0] text-[#054A47] font-semibold text-xs font-mono hover:opacity-90 cursor-pointer shadow-sm"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Prompt</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {VIBE_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setVibe(preset);
                          setPromptEdited(false);
                        }}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono transition cursor-pointer ${
                          vibe === preset
                            ? "bg-[#40E0D0]/20 border-[#40E0D0] text-[#40E0D0]"
                            : "border-dashed border-[#40E0D0]/30 bg-[#054A47]/60 text-[#FDF4E3]/75 hover:border-[#40E0D0]"
                        }`}
                      >
                        + {preset}
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    value={vibe}
                    onChange={(e) => {
                      setVibe(e.target.value);
                      setPromptEdited(false);
                    }}
                    placeholder="Or type your own world setting / vibe..."
                    className="w-full px-3 py-2 rounded-xl bg-[#054A47] border border-[#40E0D0]/25 text-xs text-[#FDF4E3] placeholder:text-[#FDF4E3]/45 focus:outline-none focus:border-[#40E0D0]"
                  />

                  <textarea
                    rows={9}
                    value={activePrompt}
                    onChange={(e) => {
                      setCustomPrompt(e.target.value);
                      setPromptEdited(true);
                    }}
                    className="w-full p-3.5 rounded-xl bg-[#054A47] border border-[#40E0D0]/20 text-xs font-mono text-[#FDF4E3]/90 leading-relaxed focus:outline-none focus:border-[#40E0D0]"
                  />
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <label
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const dropped = e.dataTransfer.files?.[0];
                      if (dropped && dropped.type.startsWith("image/")) {
                        setFile(dropped);
                        setError(null);
                      }
                    }}
                    className={`block relative w-full aspect-video rounded-2xl border-2 border-dashed overflow-hidden transition cursor-pointer ${
                      isDragging
                        ? "border-[#40E0D0] bg-[#40E0D0]/15"
                        : "border-[#40E0D0]/40 bg-[#054A47]/80 hover:border-[#40E0D0]"
                    }`}
                  >
                    {previewUrl ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={previewUrl}
                          alt="Mural preview"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-[#054A47]/90 border border-[#40E0D0]/40 text-xs font-mono text-[#FDF4E3] inline-flex items-center gap-1.5">
                          <Upload className="w-3.5 h-3.5 text-[#40E0D0]" />
                          <span>Replace Image</span>
                        </div>
                      </>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2.5 p-6 text-center">
                        <div className="w-12 h-12 rounded-2xl bg-[#40E0D0]/15 border border-[#40E0D0]/35 flex items-center justify-center text-[#40E0D0]">
                          <ImagePlus className="w-6 h-6" />
                        </div>
                        <div className="text-sm font-semibold text-[#FDF4E3]">
                          Drop your 4:3 mural image here, or click to browse
                        </div>
                        <div className="text-xs font-mono text-[#FDF4E3]/60">
                          PNG, JPG, or WebP · up to 18MB
                        </div>
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const picked = e.target.files?.[0];
                        if (picked) {
                          setFile(picked);
                          setError(null);
                        }
                        e.target.value = "";
                      }}
                    />
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setAutoLocate((v) => !v)}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#054A47] border border-[#40E0D0]/20 hover:border-[#40E0D0]/45 transition cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-2.5">
                        <Wand2
                          className={`w-4 h-4 ${
                            autoLocate ? "text-[#FFB703]" : "text-[#FDF4E3]/40"
                          }`}
                        />
                        <div>
                          <div className="text-xs font-medium text-[#FDF4E3]">
                            Auto-Locate Beacons
                          </div>
                          <div className="text-[10px] font-mono text-[#FDF4E3]/60">
                            Only for your {selectedIds.length} selected clippings
                          </div>
                        </div>
                      </div>
                      <span
                        className={`w-8 h-4.5 rounded-full p-0.5 flex items-center transition-colors ${
                          autoLocate
                            ? "bg-[#40E0D0] justify-end"
                            : "bg-[#075B57] justify-start"
                        }`}
                      >
                        <span className="w-3.5 h-3.5 rounded-full bg-[#054A47]" />
                      </span>
                    </button>

                    <div className="px-3.5 py-2.5 rounded-xl bg-[#054A47] border border-[#40E0D0]/20 flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#FDF4E3]">
                        Initial Status
                      </span>
                      <select
                        value={initialStatus}
                        onChange={(e) => setInitialStatus(e.target.value as HeroStatus)}
                        className="px-2.5 py-1 rounded-lg bg-[#075B57] border border-[#40E0D0]/25 text-xs font-mono text-[#FDF4E3]"
                      >
                        <option value="draft">Draft (review pins first)</option>
                        <option value="published">Published (live now)</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <div className="px-3.5 py-2.5 rounded-xl bg-rose-400/15 border border-rose-300/40 text-xs font-mono text-rose-200">
                  {error}
                </div>
              )}
            </div>

            <div className="px-5 sm:px-6 py-4 border-t border-[#40E0D0]/20 bg-[#064E4B]/70 flex items-center justify-between gap-3">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#40E0D0]/30 text-xs font-mono text-[#FDF4E3] hover:border-[#40E0D0] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 rounded-xl text-xs font-mono text-[#FDF4E3]/70 hover:text-[#FDF4E3] cursor-pointer"
                >
                  Cancel
                </button>
              )}

              {step < 3 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                  disabled={selectedIds.length === 0}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#40E0D0] text-[#054A47] font-semibold text-xs font-mono hover:opacity-90 disabled:opacity-45 cursor-pointer"
                >
                  <span>
                    {step === 1 ? "Next: Build Prompt" : "Next: Upload Mural"}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleManualSubmit}
                  disabled={!file || selectedIds.length === 0 || submitting}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#40E0D0] text-[#054A47] font-semibold text-xs font-mono hover:opacity-90 disabled:opacity-45 cursor-pointer shadow-md shadow-[#40E0D0]/20"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {submitting
                      ? autoLocate
                        ? "Uploading & Locating Beacons..."
                        : "Uploading Mural..."
                      : `Create ${volumeLabel.trim() || `Vol. ${nextVersion}`}`}
                  </span>
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
