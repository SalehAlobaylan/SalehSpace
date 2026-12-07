"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ImagePlus,
  Layers,
  Sparkles,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import type { CommitStory, HeroSnapshot, HeroStatus } from "@/lib/commitStoryTypes";

interface NewVolumeModalProps {
  open: boolean;
  stories: CommitStory[];
  heroes: HeroSnapshot[];
  initialFile?: File | null;
  onClose: () => void;
  onCreated: (hero: HeroSnapshot, storage: string, locatorProvider: string) => void;
}

const VIBE_PRESETS = [
  "Sunlit coastal workshop & bay",
  "Arabian desert observatory & oases",
  "Mediterranean harbor terrace",
  "Golden hour glass train concourse",
  "Botanical hilltop cartography studio",
];

const STYLE_PREFIX = [
  "Joyful, optimistic, adult editorial illustration in the style of The New Yorker, Monocle magazine, and refined French ligne claire hand-drawn ink linework with warm sunlit watercolor and gouache washes on bright warm ivory paper (#FDF8EE).",
  "Rich, positive, intelligent storytelling — lively and human, never childish, never crayon or stick-figure art, never dark or dystopian, and NO floating islands and NO 3D renders.",
  "Harmonious sunlit palette: luminous teal (#0B7A75), bright turquoise (#40E0D0), warm honey gold (#FFB703), soft terracotta (#E07A5F), and crisp fine ink lines.",
  "Wide 16:9 panoramic composition filling the full page edge-to-edge.",
  "Strictly ZERO text, ZERO letters, ZERO numbers, ZERO labels, and ZERO watermarks.",
].join(" ");

function buildClientPrompt(selectedStories: CommitStory[], vibe: string): string {
  const vibeLine = vibe.trim()
    ? `World Setting & Vibe: ${vibe.trim()}`
    : "World Setting & Vibe: A bright, optimistic panoramic landscape or architectural vista that weaves each creation naturally into one cohesive sunlit world.";
  const landmarks = selectedStories
    .map(
      (s, i) =>
        `${i + 1}. [${s.repo_name}] ${s.title} — ${s.hero_landmark || s.explanation}`
    )
    .join("\n");
  return `${STYLE_PREFIX}\n\n${vibeLine}\n\nWeave these real engineering creations naturally and playfully across distinct areas of the panorama so each one has breathing room:\n${landmarks}`;
}

export default function NewVolumeModal({
  open,
  stories,
  heroes,
  initialFile = null,
  onClose,
  onCreated,
}: NewVolumeModalProps) {
  const nextVersion = (heroes[0]?.version || 0) + 1;
  const defaultMonth = new Date().toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });

  // Stories already placed on ANY existing published volume
  const placedElsewhereIds = useMemo(() => {
    const set = new Set<string>();
    for (const h of heroes) {
      if (h.status !== "published") continue;
      for (const id of Object.keys(h.beacons || {})) {
        set.add(id);
      }
    }
    return set;
  }, [heroes]);

  const unplacedStories = useMemo(
    () => stories.filter((s) => !placedElsewhereIds.has(s.id)),
    [stories, placedElsewhereIds]
  );

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [volumeLabel, setVolumeLabel] = useState(`Vol. ${nextVersion} · ${defaultMonth}`);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [vibe, setVibe] = useState("");
  const [customPrompt, setCustomPrompt] = useState("");
  const [promptEdited, setPromptEdited] = useState(false);
  const [copied, setCopied] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [autoLocate, setAutoLocate] = useState(true);
  const [initialStatus, setInitialStatus] = useState<HeroStatus>("draft");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset state whenever the modal opens
  useEffect(() => {
    if (!open) return;
    const defaultPick =
      unplacedStories.length > 0
        ? unplacedStories.slice(0, 7).map((s) => s.id)
        : stories.slice(0, 7).map((s) => s.id);
    setSelectedIds(defaultPick);
    setVolumeLabel(`Vol. ${nextVersion} · ${defaultMonth}`);
    setVibe("");
    setPromptEdited(false);
    setError(null);
    setAutoLocate(true);
    setInitialStatus("draft");
    if (initialFile) {
      setFile(initialFile);
      setStep(1);
    } else {
      setFile(null);
      setStep(1);
    }
  }, [open, initialFile, nextVersion, defaultMonth, stories, unplacedStories]);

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

  const handleSubmit = async () => {
    if (!file) {
      setError("Please drop or select your 16:9 mural image first.");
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#032E2C]/80 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[90dvh] rounded-2xl border border-[#40E0D0]/35 bg-gradient-to-br from-[#096E69] to-[#075B57] text-[#FDF4E3] shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#40E0D0]/20 bg-[#064E4B]/70 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#40E0D0]/15 border border-[#40E0D0]/40 flex items-center justify-center text-[#40E0D0]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold serif leading-tight">
                Create New Volume
              </h2>
              <p className="text-[11px] font-mono text-[#FDF4E3]/65">
                3 quick steps — pick clippings, copy prompt, upload mural
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="p-1.5 rounded-lg border border-[#40E0D0]/20 hover:border-[#40E0D0] text-[#FDF4E3]/70 hover:text-[#FDF4E3] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Stepper Bar */}
        <div className="px-6 py-3 bg-[#064E4B]/40 border-b border-[#40E0D0]/15 flex items-center gap-2">
          {(
            [
              { n: 1 as const, label: "1. Pick Clippings" },
              { n: 2 as const, label: "2. Illustration Prompt" },
              { n: 3 as const, label: "3. Upload & Auto-Pin" },
            ] as const
          ).map((s) => {
            const active = step === s.n;
            const done = step > s.n;
            return (
              <button
                key={s.n}
                type="button"
                onClick={() => setStep(s.n)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-mono transition cursor-pointer ${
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

        {/* Step Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* STEP 1: Pick Clippings + Volume Name */}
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
                    placeholder={`Vol. ${nextVersion} · ${defaultMonth}`}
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
                          : selectedIds.length <= 7
                            ? "text-[#40E0D0]"
                            : "text-[#FFB703]"
                      }`}
                    >
                      {selectedIds.length} / 7 recommended
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick selection bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono text-[#FDF4E3]/70 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#40E0D0]" />
                  <span>Only checked clippings will be included in the prompt &amp; pins.</span>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIds(unplacedStories.slice(0, 7).map((s) => s.id))
                    }
                    className="px-2.5 py-1 rounded-lg bg-[#054A47] border border-[#40E0D0]/25 text-[11px] font-mono text-[#40E0D0] hover:border-[#40E0D0] cursor-pointer"
                  >
                    New / Unplaced ({unplacedStories.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIds(stories.slice(0, 7).map((s) => s.id))}
                    className="px-2.5 py-1 rounded-lg bg-[#054A47] border border-[#FDF4E3]/20 text-[11px] font-mono text-[#FDF4E3]/80 hover:border-[#FDF4E3]/50 cursor-pointer"
                  >
                    Latest 7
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

              {/* Clippings Checklist */}
              <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
                {stories.map((story) => {
                  const checked = selectedIds.includes(story.id);
                  const alreadyPublished = placedElsewhereIds.has(story.id);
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
                          {alreadyPublished ? (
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

          {/* STEP 2: Tailored Creative Director Prompt */}
          {step === 2 && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-[#FFB703]">
                    Tailored Prompt for {selectedStories.length} Selected Clippings
                  </div>
                  <p className="text-xs text-[#FDF4E3]/70 mt-0.5">
                    Copy this into Gemini or ChatGPT to generate your 16:9 panoramic illustration, then continue to Step 3.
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

              {/* Quick Vibe Presets */}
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

          {/* STEP 3: Upload Mural & Auto-Pin */}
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
                      Drop your 16:9 mural image here, or click to browse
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

              {/* Upload Options */}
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

        {/* Modal Footer Navigation */}
        <div className="px-6 py-4 border-t border-[#40E0D0]/20 bg-[#064E4B]/70 flex items-center justify-between gap-3">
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
              onClick={handleSubmit}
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
      </div>
    </div>
  );
}
