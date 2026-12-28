"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Crosshair,
  Eye,
  EyeOff,
  FileText,
  FolderGit2,
  Grid3X3,
  Languages,
  Lock,
  LogOut,
  MapPin,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import RepoSourcesManager from "./RepoSourcesManager";
import NewVolumeModal from "./NewVolumeModal";
import type {
  BeaconMap,
  CommitStory,
  HeroSnapshot,
  HeroStatus,
  MuralBeacon,
  StoriesPayload,
} from "@/lib/commitStoryTypes";

interface ClippingsStudioProps {
  initialAuthenticated: boolean;
  initialData: StoriesPayload | null;
  initialPrompt: string;
}

const DEFAULT_PIN: MuralBeacon = { x: 0.5, y: 0.5, zoom: 2.0, source: "manual" };

const VIBE_PRESETS = [
  "Sunlit coastal workshop & bay",
  "Arabian desert observatory & oases",
  "Mediterranean harbor terrace",
  "Golden hour glass train concourse",
];

function beaconsEqual(a: BeaconMap, b: BeaconMap): boolean {
  return JSON.stringify(a || {}) === JSON.stringify(b || {});
}

export default function ClippingsStudio({
  initialAuthenticated,
  initialData,
  initialPrompt,
}: ClippingsStudioProps) {
  const [authed, setAuthed] = useState(initialAuthenticated);
  const [secretInput, setSecretInput] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [heroes, setHeroes] = useState<HeroSnapshot[]>(initialData?.heroes || []);
  const [stories, setStories] = useState<CommitStory[]>(initialData?.stories || []);
  const [selectedHeroId, setSelectedHeroId] = useState<string | null>(
    initialData?.heroes?.[0]?.id ?? null
  );

  const activeHero = useMemo(
    () => heroes.find((h) => h.id === selectedHeroId) ?? heroes[0] ?? null,
    [heroes, selectedHeroId]
  );

  const [beacons, setBeacons] = useState<BeaconMap>(
    initialData?.heroes?.[0]?.beacons || {}
  );
  const [volumeLabel, setVolumeLabel] = useState<string>(
    initialData?.heroes?.[0]?.volume_label ||
      (initialData?.heroes?.[0] ? `Vol. ${initialData.heroes[0].version}` : "Vol. 1")
  );
  const [status, setStatus] = useState<HeroStatus>(
    initialData?.heroes?.[0]?.status || "published"
  );
  const [selectedStoryId, setSelectedStoryId] = useState<string | null>(
    initialData?.stories?.[0]?.id ?? null
  );

  const [studioTab, setStudioTab] = useState<"mural" | "repos">("mural");
  const [repoSummary, setRepoSummary] = useState<{ included: number; total: number } | null>(null);

  // Upgraded Studio UI states
  const [newVolumeOpen, setNewVolumeOpen] = useState(false);
  const [newVolumeMode, setNewVolumeMode] = useState<"auto" | "manual">("auto");
  const [droppedFile, setDroppedFile] = useState<File | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [clippingFilter, setClippingFilter] = useState<
    "all" | "unassigned" | "mapped" | "unplaced" | "skipped"
  >("all");
  const [clippingSearch, setClippingSearch] = useState("");
  const [inspectorTab, setInspectorTab] = useState<"beacon" | "copy">("beacon");
  const [copyLangTab, setCopyLangTab] = useState<"en" | "ar">("en");
  const [showGrid, setShowGrid] = useState(false);
  const [showPins, setShowPins] = useState(true);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [promptOpen, setPromptOpen] = useState(false);
  const [promptScope, setPromptScope] = useState<"unplaced" | "mapped" | "all">("unplaced");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const tab = new URLSearchParams(window.location.search).get("tab");
    if (tab === "repos") setStudioTab("repos");
  }, []);

  const [customVibe, setCustomVibe] = useState("");
  const [promptText, setPromptText] = useState(initialPrompt);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [editProjectEn, setEditProjectEn] = useState("");
  const [editProjectAr, setEditProjectAr] = useState("");
  const [editTaglineEn, setEditTaglineEn] = useState("");
  const [editTaglineAr, setEditTaglineAr] = useState("");
  const [editTitleEn, setEditTitleEn] = useState("");
  const [editExplEn, setEditExplEn] = useState("");
  const [editTitleAr, setEditTitleAr] = useState("");
  const [editExplAr, setEditExplAr] = useState("");
  const [editHighlightsEn, setEditHighlightsEn] = useState("");
  const [editHighlightsAr, setEditHighlightsAr] = useState("");

  const selectedStoryObj = useMemo(
    () => stories.find((s) => s.id === selectedStoryId) ?? null,
    [stories, selectedStoryId]
  );

  useEffect(() => {
    setConfirmDeleteId(null);
    if (!selectedStoryObj) return;
    setEditProjectEn(selectedStoryObj.project_name || "");
    setEditProjectAr(selectedStoryObj.project_name_ar || "");
    setEditTaglineEn(selectedStoryObj.project_tagline || "");
    setEditTaglineAr(selectedStoryObj.project_tagline_ar || "");
    setEditTitleEn(selectedStoryObj.title || "");
    setEditExplEn(selectedStoryObj.explanation || "");
    setEditTitleAr(selectedStoryObj.title_ar || "");
    setEditExplAr(selectedStoryObj.explanation_ar || "");
    setEditHighlightsEn((selectedStoryObj.highlights || []).join("\n"));
    setEditHighlightsAr((selectedStoryObj.highlights_ar || []).join("\n"));
  }, [selectedStoryObj]);

  const canvasRef = useRef<HTMLDivElement>(null);
  const draggingStoryRef = useRef<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  }, []);

  const syncHeroIntoEditor = useCallback((hero: HeroSnapshot | null) => {
    if (!hero) return;
    setSelectedHeroId(hero.id);
    setBeacons(hero.beacons || {});
    setVolumeLabel(hero.volume_label || `Vol. ${hero.version}`);
    setStatus(hero.status || "published");
    if (hero.world_prompt) setPromptText(hero.world_prompt);
  }, []);

  // Dirty state tracking for Volume & Copy
  const isVolumeDirty = useMemo(() => {
    if (!activeHero) return false;
    const savedLabel = activeHero.volume_label || `Vol. ${activeHero.version}`;
    return (
      !beaconsEqual(beacons, activeHero.beacons || {}) ||
      volumeLabel.trim() !== savedLabel ||
      status !== (activeHero.status || "published")
    );
  }, [activeHero, beacons, volumeLabel, status]);

  const isCopyDirty = useMemo(() => {
    if (!selectedStoryObj) return false;
    return (
      editProjectEn !== (selectedStoryObj.project_name || "") ||
      editProjectAr !== (selectedStoryObj.project_name_ar || "") ||
      editTaglineEn !== (selectedStoryObj.project_tagline || "") ||
      editTaglineAr !== (selectedStoryObj.project_tagline_ar || "") ||
      editTitleEn !== (selectedStoryObj.title || "") ||
      editExplEn !== (selectedStoryObj.explanation || "") ||
      editTitleAr !== (selectedStoryObj.title_ar || "") ||
      editExplAr !== (selectedStoryObj.explanation_ar || "") ||
      editHighlightsEn !== (selectedStoryObj.highlights || []).join("\n") ||
      editHighlightsAr !== (selectedStoryObj.highlights_ar || []).join("\n")
    );
  }, [
    selectedStoryObj,
    editProjectEn,
    editProjectAr,
    editTaglineEn,
    editTaglineAr,
    editTitleEn,
    editExplEn,
    editTitleAr,
    editExplAr,
    editHighlightsEn,
    editHighlightsAr,
  ]);

  const featuredVolumesMap = useMemo(() => {
    const map = new Map<string, Array<{ id: string; version: number; label: string }>>();
    const activeHeroes = heroes.filter((h) => h.status !== "archived");
    for (const h of activeHeroes) {
      const label = h.volume_label || `Vol. ${h.version}`;
      const beaconIds = new Set(Object.keys(h.beacons || {}));
      for (const s of stories) {
        if (beaconIds.has(s.id) || s.volume_id === h.id) {
          const list = map.get(s.id) ?? [];
          if (!list.some((item) => item.id === h.id)) {
            list.push({ id: h.id, version: h.version, label });
          }
          map.set(s.id, list);
        }
      }
    }
    return map;
  }, [heroes, stories]);

  const mappedCount = useMemo(
    () => stories.filter((s) => Boolean(beacons[s.id])).length,
    [stories, beacons]
  );
  const unplacedCount = stories.length - mappedCount;
  const unassignedCount = useMemo(
    () =>
      stories.filter(
        (s) => !s.is_skipped && (featuredVolumesMap.get(s.id)?.length ?? 0) === 0
      ).length,
    [stories, featuredVolumesMap]
  );
  const skippedCount = useMemo(
    () => stories.filter((s) => s.is_skipped).length,
    [stories]
  );
  const arReadyCount = useMemo(
    () => stories.filter((s) => Boolean(s.title_ar && s.explanation_ar)).length,
    [stories]
  );

  const visibleStories = useMemo(() => {
    const q = clippingSearch.trim().toLowerCase();
    return stories
      .map((story, idx) => ({
        story,
        idx,
        pin: beacons[story.id],
        featuredIn: featuredVolumesMap.get(story.id) ?? [],
      }))
      .filter(({ story, pin, featuredIn }) => {
        if (clippingFilter === "unassigned" && (story.is_skipped || featuredIn.length > 0)) {
          return false;
        }
        if (clippingFilter === "mapped" && !pin) return false;
        if (clippingFilter === "unplaced" && (pin || story.is_skipped)) return false;
        if (clippingFilter === "skipped" && !story.is_skipped) return false;
        if (q) {
          const hay = `${story.title} ${story.title_ar || ""} ${story.repo_name} ${story.project_name || ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [stories, beacons, featuredVolumesMap, clippingFilter, clippingSearch]);

  const fetchAdminData = useCallback(
    async (opts?: { vibe?: string; scope?: "unplaced" | "mapped" | "all"; heroId?: string | null }) => {
      const params = new URLSearchParams();
      if (opts?.vibe?.trim()) params.set("vibe", opts.vibe.trim());
      if (opts?.scope) params.set("scope", opts.scope);
      const targetHeroId = opts?.heroId ?? selectedHeroId;
      if (targetHeroId) params.set("heroId", targetHeroId);
      const q = params.toString() ? `?${params.toString()}` : "";

      const res = await fetch(`/api/admin/clippings${q}`);
      if (res.status === 401) {
        setAuthed(false);
        return;
      }
      if (!res.ok) throw new Error("Failed to load studio data");
      const json = (await res.json()) as StoriesPayload & { suggestedPrompt: string };
      setHeroes(json.heroes || []);
      setStories(json.stories || []);
      setPromptText(json.suggestedPrompt || "");
      if (json.heroes?.length && !selectedHeroId) {
        syncHeroIntoEditor(json.heroes[0]);
      }
      if (json.stories?.length && !selectedStoryId) {
        setSelectedStoryId(json.stories[0].id);
      }
    },
    [selectedHeroId, selectedStoryId, syncHeroIntoEditor]
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/admin/clippings/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: secretInput }),
      });
      if (!res.ok) {
        setAuthError("Incorrect passcode.");
        return;
      }
      setAuthed(true);
      setSecretInput("");
      await fetchAdminData();
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/clippings/auth", { method: "DELETE" });
    setAuthed(false);
  };

  const updatePinCoords = (storyId: string, clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const x = Math.max(0.05, Math.min(0.95, (clientX - rect.left) / rect.width));
    const y = Math.max(0.05, Math.min(0.95, (clientY - rect.top) / rect.height));
    setBeacons((prev) => ({
      ...prev,
      [storyId]: {
        ...(prev[storyId] || DEFAULT_PIN),
        x: Number(x.toFixed(4)),
        y: Number(y.toFixed(4)),
        source: "manual",
      },
    }));
  };

  const nudgePin = (storyId: string, dx: number, dy: number) => {
    setBeacons((prev) => {
      const cur = prev[storyId] || DEFAULT_PIN;
      return {
        ...prev,
        [storyId]: {
          ...cur,
          x: Number(Math.max(0.05, Math.min(0.95, cur.x + dx)).toFixed(4)),
          y: Number(Math.max(0.05, Math.min(0.95, cur.y + dy)).toFixed(4)),
          source: "manual",
        },
      };
    });
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingStoryRef.current) return;
    updatePinCoords(draggingStoryRef.current, e.clientX, e.clientY);
  };

  const handleCanvasPointerUp = () => {
    draggingStoryRef.current = null;
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!selectedStoryId) return;
    if ((e.target as HTMLElement).closest("[data-pin='true']")) return;
    if ((e.target as HTMLElement).closest("[data-hud='true']")) return;
    updatePinCoords(selectedStoryId, e.clientX, e.clientY);
  };

  const handleSave = async (nextStatus?: HeroStatus) => {
    if (!activeHero) return;
    const finalStatus = nextStatus ?? status;
    setBusyMessage(finalStatus === "published" ? "Publishing live..." : "Saving beacons...");
    try {
      const res = await fetch("/api/admin/clippings/beacons", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          heroId: activeHero.id,
          beacons,
          volume_label: volumeLabel.trim() || `Vol. ${activeHero.version}`,
          status: finalStatus,
          world_prompt: promptText.trim() || null,
        }),
      });
      if (!res.ok) throw new Error("Failed to save");
      const json = (await res.json()) as { hero: HeroSnapshot };
      setHeroes((prev) => prev.map((h) => (h.id === json.hero.id ? json.hero : h)));
      setStatus(json.hero.status);
      showToast(
        finalStatus === "published"
          ? "Saved & published live to SalehSpace!"
          : "Saved volume beacons."
      );
    } catch {
      showToast("Error saving changes.");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleRemovePin = (storyId: string) => {
    setBeacons((prev) => {
      if (!prev[storyId]) return prev;
      const next = { ...prev };
      delete next[storyId];
      return next;
    });
    showToast("Removed beacon from this mural. Click Save to apply.");
  };

  const handleAutoLocate = async () => {
    if (!activeHero) return;
    const mappedIds = Object.keys(beacons);
    const storyIds = mappedIds.length > 0 ? mappedIds : undefined;
    setBusyMessage(
      mappedIds.length > 0
        ? `Running Vision Auto-Locator for ${mappedIds.length} mapped clippings...`
        : "Running Vision Auto-Locator..."
    );
    try {
      const res = await fetch("/api/admin/clippings/locate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          heroId: activeHero.id,
          preserveManual: false,
          storyIds,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        provider?: string;
        hero?: HeroSnapshot;
        error?: string;
      };
      if (!res.ok || !json.hero) throw new Error(json.error || "Locate failed");
      setHeroes((prev) => prev.map((h) => (h.id === json.hero!.id ? json.hero! : h)));
      setBeacons(json.hero.beacons || {});
      showToast(`Beacons detected via ${json.provider}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Auto-locate failed");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleSelectCandidate = async (candidateId: string) => {
    if (!activeHero) return;
    setBusyMessage(`Switching mural to Candidate ${candidateId}...`);
    try {
      const res = await fetch("/api/admin/clippings/candidates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          heroId: activeHero.id,
          candidateId,
          autoLocate: true,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        hero?: HeroSnapshot;
        locatorProvider?: string;
        error?: string;
      };
      if (!res.ok || !json.hero) throw new Error(json.error || "Failed to switch candidate");
      setHeroes((prev) => prev.map((h) => (h.id === json.hero!.id ? json.hero! : h)));
      syncHeroIntoEditor(json.hero);
      showToast(`Switched mural to Candidate ${candidateId} (beacons: ${json.locatorProvider || "synced"})`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to switch candidate");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleFileUpload = async (file: File) => {
    setBusyMessage("Uploading mural & auto-locating beacons...");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("volume_label", `Vol. ${(heroes[0]?.version || 0) + 1}`);
      form.append("world_prompt", promptText);
      form.append("status", "draft");
      form.append("auto_locate", "true");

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
      if (!res.ok || !json.hero) throw new Error(json.error || "Upload failed");
      setHeroes((prev) => [json.hero!, ...prev]);
      syncHeroIntoEditor(json.hero);
      showToast(`Uploaded (${json.storage}) · Beacons via ${json.locatorProvider}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleRefreshPrompt = async (
    scopeOverride?: "unplaced" | "mapped" | "all",
    vibeOverride?: string
  ) => {
    const nextScope = scopeOverride ?? promptScope;
    const nextVibe = vibeOverride ?? customVibe;
    if (scopeOverride) setPromptScope(scopeOverride);
    if (vibeOverride !== undefined) setCustomVibe(vibeOverride);

    setBusyMessage("Rebuilding Creative Director prompt...");
    try {
      await fetchAdminData({ vibe: nextVibe, scope: nextScope });
      showToast(`Prompt rebuilt (${nextScope}).`);
    } finally {
      setBusyMessage(null);
    }
  };

  const handleCopyPrompt = async () => {
    await navigator.clipboard.writeText(promptText);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 1800);
  };

  const handleSaveStoryCopy = async () => {
    if (!selectedStoryId) return;
    setBusyMessage("Saving bilingual clipping copy...");
    try {
      const res = await fetch("/api/admin/clippings/stories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storyId: selectedStoryId,
          project_name: editProjectEn || null,
          project_name_ar: editProjectAr || null,
          project_tagline: editTaglineEn || null,
          project_tagline_ar: editTaglineAr || null,
          title: editTitleEn,
          explanation: editExplEn,
          title_ar: editTitleAr || null,
          explanation_ar: editExplAr || null,
          highlights: editHighlightsEn.split("\n").map((l) => l.trim()).filter(Boolean),
          highlights_ar: editHighlightsAr.split("\n").map((l) => l.trim()).filter(Boolean),
        }),
      });
      const json = (await res.json()) as { story?: CommitStory; error?: string };
      if (!res.ok || !json.story) throw new Error(json.error || "Save failed");
      setStories((prev) =>
        prev.map((s) => (s.id === json.story!.id ? json.story! : s))
      );
      showToast("Saved EN + AR clipping copy.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save copy");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleNormalizeStory = async (storyId: string) => {
    setBusyMessage("Analyzing GitHub repo & translating to Arabic...");
    try {
      const res = await fetch("/api/admin/clippings/stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storyId }),
      });
      const json = (await res.json()) as {
        story?: CommitStory;
        provider?: string;
        error?: string;
      };
      if (!res.ok || !json.story) throw new Error(json.error || "Normalization failed");
      setStories((prev) =>
        prev.map((s) => (s.id === json.story!.id ? json.story! : s))
      );
      showToast(`Normalized EN + AR via ${json.provider || "AI"}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Normalization failed");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleNormalizeAllStories = async () => {
    setBusyMessage("Analyzing GitHub repos & normalizing all clippings (EN + AR)...");
    try {
      const res = await fetch("/api/admin/clippings/stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: true, onlyMissing: false }),
      });
      const json = (await res.json()) as {
        stories?: CommitStory[];
        updatedCount?: number;
        provider?: string;
        error?: string;
      };
      if (!res.ok || !json.stories) throw new Error(json.error || "Batch normalize failed");
      const map = new Map(json.stories.map((s) => [s.id, s]));
      setStories((prev) => prev.map((s) => map.get(s.id) ?? s));
      showToast(`Normalized ${json.updatedCount ?? json.stories.length} clippings (EN + AR).`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Batch normalize failed");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleDeleteStory = async (storyId: string) => {
    setBusyMessage("Deleting clipping...");
    try {
      const res = await fetch("/api/admin/clippings/stories", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storyId }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to delete clipping");
      }
      setStories((prev) => {
        const next = prev.filter((s) => s.id !== storyId);
        if (selectedStoryId === storyId) {
          setSelectedStoryId(next[0]?.id ?? null);
        }
        return next;
      });
      setBeacons((prev) => {
        if (!prev[storyId]) return prev;
        const next = { ...prev };
        delete next[storyId];
        return next;
      });
      setHeroes((prev) =>
        prev.map((h) => {
          if (!h.beacons?.[storyId]) return h;
          const nextBeacons = { ...h.beacons };
          delete nextBeacons[storyId];
          return { ...h, beacons: nextBeacons };
        })
      );
      setConfirmDeleteId(null);
      showToast("Clipping permanently deleted.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to delete clipping");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleToggleSkipped = async (storyId: string, nextSkipped: boolean) => {
    setBusyMessage(nextSkipped ? "Marking clipping as skipped..." : "Restoring clipping...");
    try {
      const res = await fetch("/api/admin/clippings/stories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storyId, is_skipped: nextSkipped }),
      });
      const json = (await res.json()) as { story?: CommitStory; error?: string };
      if (!res.ok || !json.story) throw new Error(json.error || "Failed to update clipping");
      setStories((prev) => prev.map((s) => (s.id === json.story!.id ? json.story! : s)));
      showToast(
        nextSkipped
          ? "Clipping marked skipped (excluded from future volumes)."
          : "Clipping restored for future volumes."
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update skipped status");
    } finally {
      setBusyMessage(null);
    }
  };

  // Unsaved changes guard & Cmd/Ctrl+S save shortcut
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isVolumeDirty || isCopyDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        if (studioTab !== "mural") return;
        e.preventDefault();
        if (inspectorTab === "copy" && isCopyDirty) {
          handleSaveStoryCopy();
        } else if (isVolumeDirty) {
          handleSave();
        }
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("keydown", onKeyDown);
    };
  });

  // Unauthenticated gate
  if (!authed) {
    return (
      <div
        dir="ltr"
        className="min-h-screen bg-gradient-to-br from-[#0B7A75] via-[#0D837E] to-[#086561] text-[#FDF4E3] flex items-center justify-center p-6"
      >
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md rounded-2xl border border-[#40E0D0]/30 bg-[#096E69]/85 backdrop-blur-md p-8 space-y-5 shadow-2xl"
        >
          <div className="flex items-center gap-2.5 text-[#40E0D0]">
            <Lock className="w-5 h-5" />
            <span className="text-xs font-mono uppercase tracking-[0.2em]">
              SalehSpace · Private Studio
            </span>
          </div>
          <h1 className="text-2xl font-bold serif">Clippings Studio</h1>
          <p className="text-sm text-[#FDF4E3]/75">
            Enter your admin passcode to manage murals, beacons, repo sources, and bilingual copy.
          </p>
          <input
            type="password"
            inputMode="numeric"
            value={secretInput}
            onChange={(e) => setSecretInput(e.target.value)}
            placeholder="Enter passcode..."
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#075B57] border border-[#40E0D0]/30 text-sm font-mono tracking-widest text-[#FDF4E3] placeholder:text-[#FDF4E3]/40 placeholder:tracking-normal focus:outline-none focus:border-[#40E0D0]"
            autoFocus
          />
          {authError && <p className="text-xs text-rose-200 font-mono">{authError}</p>}
          <button
            type="submit"
            disabled={authLoading || !secretInput.trim()}
            className="w-full py-2.5 rounded-lg bg-[#40E0D0] text-[#054A47] font-semibold text-sm hover:opacity-90 disabled:opacity-50 transition cursor-pointer"
          >
            {authLoading ? "Verifying..." : "Enter Studio"}
          </button>
        </form>
      </div>
    );
  }

  const selectedStoryIndex = stories.findIndex((s) => s.id === selectedStoryId);
  const selectedStory = selectedStoryIndex >= 0 ? stories[selectedStoryIndex] : null;
  const selectedPin = selectedStoryId ? beacons[selectedStoryId] ?? null : null;

  return (
    <div
      dir="ltr"
      className="h-dvh overflow-y-auto bg-gradient-to-br from-[#0B7A75] via-[#0D837E] to-[#086561] text-[#FDF4E3] flex flex-col"
    >
      {/* Top Studio Header */}
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 px-6 py-3 border-b border-[#40E0D0]/20 bg-[#096B67]/92 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/en"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-[#FDF4E3]/80 hover:text-[#40E0D0] transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Site</span>
          </Link>
          <span className="opacity-30">|</span>
          <nav className="flex items-center gap-1 bg-[#075B57] p-0.5 rounded-xl border border-[#40E0D0]/25">
            <button
              type="button"
              onClick={() => setStudioTab("mural")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono transition cursor-pointer ${
                studioTab === "mural"
                  ? "bg-[#40E0D0] text-[#054A47] font-semibold shadow-sm"
                  : "text-[#FDF4E3]/80 hover:text-[#40E0D0]"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Clippings Studio</span>
            </button>
            <button
              type="button"
              onClick={() => setStudioTab("repos")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono transition cursor-pointer ${
                studioTab === "repos"
                  ? "bg-[#40E0D0] text-[#054A47] font-semibold shadow-sm"
                  : "text-[#FDF4E3]/80 hover:text-[#40E0D0]"
              }`}
            >
              <FolderGit2 className="w-3.5 h-3.5" />
              <span>Repo Sources</span>
              {repoSummary && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                    studioTab === "repos"
                      ? "bg-[#054A47]/20 text-[#054A47]"
                      : "bg-[#064E4B] text-[#40E0D0]"
                  }`}
                >
                  {repoSummary.included}/{repoSummary.total}
                </span>
              )}
            </button>
            <Link
              href="/en/admin/stats"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono text-[#FDF4E3]/80 hover:text-[#40E0D0] transition"
            >
              <BarChart3 className="w-3.5 h-3.5 text-[#FFB703]" />
              <span>Stats</span>
            </Link>
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {studioTab === "mural" && (
            <>
              <select
                value={activeHero?.id || ""}
                onChange={(e) => {
                  const found = heroes.find((h) => h.id === e.target.value) ?? null;
                  syncHeroIntoEditor(found);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#075B57] border border-[#40E0D0]/30 text-xs font-mono text-[#FDF4E3]"
              >
                {heroes.map((h) => (
                  <option key={h.id} value={h.id}>
                    v{h.version} · {h.volume_label || `Vol. ${h.version}`} ({h.status})
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleNormalizeAllStories}
                disabled={stories.length === 0 || Boolean(busyMessage)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#FFB703]/45 bg-[#0E8B85]/70 hover:border-[#FFB703] text-xs font-mono cursor-pointer disabled:opacity-50 transition"
              >
                <Languages className="w-3.5 h-3.5 text-[#FFB703]" />
                <span>Normalize All</span>
              </button>

              <button
                type="button"
                onClick={handleAutoLocate}
                disabled={!activeHero || Boolean(busyMessage)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#40E0D0]/35 bg-[#0E8B85]/70 hover:border-[#40E0D0] text-xs font-mono cursor-pointer disabled:opacity-50 transition"
              >
                <Wand2 className="w-3.5 h-3.5 text-[#FFB703]" />
                <span>Auto-Detect</span>
              </button>

              {isVolumeDirty && (
                <button
                  type="button"
                  onClick={() => syncHeroIntoEditor(activeHero)}
                  disabled={Boolean(busyMessage)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#FDF4E3]/25 text-xs font-mono text-[#FDF4E3]/80 hover:border-[#FDF4E3]/60 cursor-pointer transition"
                  title="Revert unsaved volume changes"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => handleSave()}
                disabled={!activeHero || Boolean(busyMessage)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono cursor-pointer disabled:opacity-50 transition ${
                  isVolumeDirty
                    ? "bg-[#FFB703] text-[#054A47] font-semibold shadow-md shadow-[#FFB703]/20"
                    : "border border-[#FDF4E3]/30 bg-[#0E8B85] hover:border-[#FDF4E3]"
                }`}
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isVolumeDirty ? "Save Changes" : "Saved"}</span>
              </button>

              <button
                type="button"
                onClick={() => handleSave("published")}
                disabled={!activeHero || Boolean(busyMessage)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#40E0D0] text-[#054A47] font-semibold text-xs font-mono hover:opacity-90 cursor-pointer disabled:opacity-50 transition"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Publish Live</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            className="p-1.5 rounded-lg border border-[#40E0D0]/20 hover:border-rose-300 text-[#FDF4E3]/70 hover:text-rose-200 cursor-pointer transition"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Status / Toast Banner */}
      {(busyMessage || toast) && (
        <div className="px-6 py-2 bg-[#075B57] border-b border-[#40E0D0]/25 text-xs font-mono text-[#40E0D0] flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 animate-pulse shrink-0" />
          <span>{busyMessage || toast}</span>
        </div>
      )}

      {/* Main Workspace */}
      {studioTab === "repos" ? (
        <RepoSourcesManager
          onSummaryChange={setRepoSummary}
          onToast={showToast}
        />
      ) : (
        <div className="flex-1 max-w-[1600px] w-full mx-auto p-6 space-y-5">
          {/* Volume Telemetry & Metadata Strip (Matches Repo Sources Polish) */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#40E0D0]/25 bg-[#075B57]/75 px-5 py-3.5 shadow-lg">
            <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
              <input
                type="text"
                value={volumeLabel}
                onChange={(e) => setVolumeLabel(e.target.value)}
                placeholder="Volume Label (e.g. Vol. 2 · Jumada I)"
                className="flex-1 min-w-[180px] max-w-[340px] px-3 py-1.5 rounded-xl bg-[#064E4B] border border-[#40E0D0]/25 text-sm font-medium text-[#FDF4E3] focus:outline-none focus:border-[#40E0D0]"
              />
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as HeroStatus)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-mono ${
                  status === "published"
                    ? "bg-[#40E0D0]/15 border-[#40E0D0]/45 text-[#40E0D0]"
                    : status === "draft"
                      ? "bg-[#FFB703]/15 border-[#FFB703]/45 text-[#FFB703]"
                      : "bg-[#064E4B] border-[#FDF4E3]/20 text-[#FDF4E3]/70"
                }`}
              >
                <option value="draft">Draft (hidden)</option>
                <option value="published">Published (live)</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="px-3 py-1.5 rounded-xl bg-[#064E4B] border border-[#40E0D0]/30 flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#40E0D0]" />
                <span className="text-xs font-mono font-bold text-[#40E0D0]">
                  {mappedCount}
                </span>
                <span className="text-[10px] font-mono text-[#FDF4E3]/65">
                  On Mural
                </span>
              </div>

              <div className="px-3 py-1.5 rounded-xl bg-[#064E4B] border border-[#FFB703]/25 flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-[#FFB703]" />
                <span className="text-xs font-mono font-bold text-[#FFB703]">
                  {unplacedCount}
                </span>
                <span className="text-[10px] font-mono text-[#FDF4E3]/65">
                  Unplaced
                </span>
              </div>

              <div className="px-3 py-1.5 rounded-xl bg-[#064E4B] border border-emerald-300/25 flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                <span className="text-xs font-mono font-bold text-emerald-300">
                  {arReadyCount}/{stories.length}
                </span>
                <span className="text-[10px] font-mono text-[#FDF4E3]/65">
                  AR Ready
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDroppedFile(null);
                  setNewVolumeMode("auto");
                  setNewVolumeOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFB703] text-[#054A47] font-semibold text-xs font-mono hover:opacity-90 transition cursor-pointer shadow-md shadow-[#FFB703]/25"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>
                  Auto-Build Next{unassignedCount > 0 ? ` (${unassignedCount})` : ""}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDroppedFile(null);
                  setNewVolumeMode("manual");
                  setNewVolumeOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#40E0D0] text-[#054A47] font-semibold text-xs font-mono hover:opacity-90 transition cursor-pointer shadow-md shadow-[#40E0D0]/20"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Volume</span>
              </button>
            </div>
          </div>

          {/* 12-Col Studio Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 8 Cols: Interactive Mural Stage + Collapsible Creative Director Prompt */}
            <div className="lg:col-span-8 space-y-5">
              {/* Interactive 16:9 Canvas with Floating HUD & Drag-Drop Upload */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingFile(true);
                }}
                onDragLeave={() => setIsDraggingFile(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingFile(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file && file.type.startsWith("image/")) {
                    setDroppedFile(file);
                    setNewVolumeMode("manual");
                    setNewVolumeOpen(true);
                  }
                }}
                className={`rounded-2xl p-2 bg-[#FDF4E3]/15 border shadow-2xl transition ${
                  isDraggingFile
                    ? "border-[#40E0D0] ring-2 ring-[#40E0D0]/50"
                    : "border-[#FDF4E3]/30"
                }`}
              >
                <div
                  ref={canvasRef}
                  onClick={handleCanvasClick}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerUp}
                  onPointerLeave={handleCanvasPointerUp}
                  className="relative w-full aspect-video rounded-xl overflow-hidden bg-[#075B57] select-none cursor-crosshair"
                >
                  {activeHero?.image_url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={activeHero.image_url}
                      alt={volumeLabel}
                      draggable={false}
                      className="w-full h-full object-cover pointer-events-none"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-sm font-mono text-[#FDF4E3]/60">
                      <Upload className="w-6 h-6 text-[#40E0D0]" />
                      <span>Drop or upload a 16:9 panoramic mural to begin placing beacons.</span>
                    </div>
                  )}

                  {/* Optional Rule-of-Thirds Composition Grid */}
                  {showGrid && (
                    <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                      {Array.from({ length: 9 }).map((_, idx) => (
                        <div
                          key={idx}
                          className="border border-[#FDF4E3]/20"
                        />
                      ))}
                    </div>
                  )}

                  {/* Floating Top-Left Active Placement Context Pill */}
                  {selectedStory && (
                    <div
                      data-hud="true"
                      className="absolute top-3 left-3 z-20 max-w-[72%] inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#054A47]/88 backdrop-blur-md border border-[#40E0D0]/35 text-[11px] font-mono text-[#FDF4E3] shadow-lg"
                    >
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          selectedPin
                            ? "bg-[#40E0D0]"
                            : "bg-[#FFB703] animate-pulse"
                        }`}
                      />
                      <span className="truncate">
                        {selectedPin ? "Editing" : "Click mural to place"}{" "}
                        <strong className="text-[#FFB703]">
                          #{selectedStoryIndex + 1}
                        </strong>{" "}
                        {selectedStory.title}
                      </span>
                    </div>
                  )}

                  {/* Floating Top-Right Canvas View Controls */}
                  <div
                    data-hud="true"
                    className="absolute top-3 right-3 z-20 flex items-center gap-1.5"
                  >
                    <button
                      type="button"
                      onClick={() => setShowGrid((v) => !v)}
                      title="Toggle composition grid"
                      className={`p-1.5 rounded-lg backdrop-blur-md border text-xs transition cursor-pointer ${
                        showGrid
                          ? "bg-[#40E0D0] text-[#054A47] border-[#40E0D0]"
                          : "bg-[#054A47]/80 text-[#FDF4E3]/80 border-[#FDF4E3]/20 hover:border-[#40E0D0]"
                      }`}
                    >
                      <Grid3X3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPins((v) => !v)}
                      title={showPins ? "Hide beacon pins" : "Show beacon pins"}
                      className={`p-1.5 rounded-lg backdrop-blur-md border text-xs transition cursor-pointer ${
                        !showPins
                          ? "bg-[#FFB703] text-[#054A47] border-[#FFB703]"
                          : "bg-[#054A47]/80 text-[#FDF4E3]/80 border-[#FDF4E3]/20 hover:border-[#40E0D0]"
                      }`}
                    >
                      {showPins ? (
                        <Eye className="w-3.5 h-3.5" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  {/* Drag-and-Drop Overlay */}
                  {isDraggingFile && (
                    <div className="absolute inset-0 z-30 bg-[#054A47]/85 backdrop-blur-sm flex flex-col items-center justify-center gap-2 border-2 border-dashed border-[#40E0D0] rounded-xl">
                      <Upload className="w-8 h-8 text-[#40E0D0]" />
                      <span className="text-sm font-mono font-semibold text-[#FDF4E3]">
                        Drop image to upload as new Volume mural
                      </span>
                    </div>
                  )}

                  {/* Draggable Beacon Pins */}
                  {showPins &&
                    stories.map((story, idx) => {
                      const pin = beacons[story.id];
                      if (!pin) return null;
                      const isSelected = selectedStoryId === story.id;
                      return (
                        <button
                          key={story.id}
                          type="button"
                          data-pin="true"
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            setSelectedStoryId(story.id);
                            draggingStoryRef.current = story.id;
                            e.currentTarget.setPointerCapture(e.pointerId);
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedStoryId(story.id);
                          }}
                          style={{
                            left: `${pin.x * 100}%`,
                            top: `${pin.y * 100}%`,
                          }}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 group cursor-grab active:cursor-grabbing ${
                            isSelected ? "z-20" : "z-10"
                          }`}
                        >
                          {isSelected && (
                            <span className="pointer-events-none absolute -inset-2 rounded-full border-2 border-[#FFB703]/70 animate-ping" />
                          )}
                          <span
                            className={`relative flex items-center justify-center w-7 h-7 rounded-full text-[11px] font-mono font-bold shadow-lg border-2 transition-transform ${
                              isSelected
                                ? "bg-[#FFB703] text-[#054A47] border-[#FDF8EE] scale-125"
                                : "bg-[#096E69]/92 text-[#FDF4E3] border-[#40E0D0] hover:scale-110"
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-9 whitespace-nowrap px-2.5 py-1 rounded-lg bg-[#054A47]/95 border border-[#40E0D0]/40 text-[10px] font-mono text-[#FDF4E3] opacity-0 group-hover:opacity-100 transition-opacity shadow-lg">
                            {story.title}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </div>

              {/* Mural Candidate Gallery & Switcher (when 2+ candidates exist) */}
              {(activeHero?.world_state_ledger?.candidates?.length ?? 0) > 1 && (
                <div className="rounded-2xl border border-[#40E0D0]/25 bg-[#075B57]/75 p-4 shadow-lg space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#FFB703]" />
                      <span className="text-xs font-mono uppercase tracking-wider text-[#FFB703]">
                        Mural Candidates ({activeHero!.world_state_ledger.candidates!.length})
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-[#FDF4E3]/65">
                      Click any concept to preview &amp; switch this volume&apos;s mural
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {activeHero!.world_state_ledger.candidates!.map((cand) => {
                      const isActive = cand.image_url === activeHero!.image_url;
                      return (
                        <button
                          key={cand.id}
                          type="button"
                          disabled={Boolean(busyMessage) || isActive}
                          onClick={() => handleSelectCandidate(cand.id)}
                          className={`group text-left rounded-xl overflow-hidden border transition flex flex-col ${
                            isActive
                              ? "border-[#40E0D0] bg-[#0E8B85]/40 ring-2 ring-[#40E0D0]/45 cursor-default"
                              : "border-[#40E0D0]/20 bg-[#054A47]/70 hover:border-[#FFB703] cursor-pointer"
                          }`}
                        >
                          <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#054A47]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={cand.image_url}
                              alt={cand.concept_name}
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                            <div className="absolute top-2 left-2 flex items-center gap-1">
                              <span className="px-2 py-0.5 rounded-full bg-[#054A47]/90 border border-[#FDF4E3]/25 text-[10px] font-mono font-bold text-[#FDF4E3]">
                                {cand.id}
                              </span>
                              {cand.is_recommended && (
                                <span className="px-2 py-0.5 rounded-full bg-[#FFB703] text-[#054A47] text-[10px] font-mono font-bold">
                                  AI Pick
                                </span>
                              )}
                            </div>
                            {isActive && (
                              <span className="absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#40E0D0] text-[#054A47] text-[10px] font-mono font-bold shadow">
                                <Check className="w-3 h-3" />
                                Active
                              </span>
                            )}
                          </div>
                          <div className="p-2.5 space-y-1 flex-1">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-xs font-semibold text-[#FDF4E3] truncate">
                                {cand.concept_name}
                              </span>
                              {typeof cand.score === "number" && (
                                <span className="text-[10px] font-mono text-[#40E0D0] shrink-0">
                                  {cand.score}/40
                                </span>
                              )}
                            </div>
                            {cand.verdict && (
                              <p className="text-[11px] text-[#FDF4E3]/65 line-clamp-2 leading-snug">
                                {cand.verdict}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Collapsible Creative Director Prompt Studio */}
              <div className="rounded-2xl border border-[#40E0D0]/25 bg-[#075B57]/75 overflow-hidden shadow-lg">
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-[#064E4B]/60 border-b border-[#40E0D0]/15">
                  <button
                    type="button"
                    onClick={() => setPromptOpen((v) => !v)}
                    className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#FFB703] cursor-pointer"
                  >
                    {promptOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#40E0D0]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#40E0D0]" />
                    )}
                    <span>Creative Director Prompt Studio</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: "unplaced" as const, label: `Unplaced (${unplacedCount})` },
                        { id: "mapped" as const, label: `On Mural (${mappedCount})` },
                        { id: "all" as const, label: `All (${stories.length})` },
                      ] as const
                    ).map((sc) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => handleRefreshPrompt(sc.id)}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-mono transition cursor-pointer ${
                          promptScope === sc.id
                            ? "bg-[#40E0D0] text-[#054A47] font-semibold"
                            : "bg-[#054A47] text-[#FDF4E3]/70 hover:text-[#FDF4E3] border border-[#40E0D0]/15"
                        }`}
                      >
                        {sc.label}
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={handleCopyPrompt}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0E8B85] border border-[#40E0D0]/35 text-xs font-mono hover:border-[#40E0D0] cursor-pointer ml-1"
                    >
                      {copiedPrompt ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#40E0D0]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Prompt</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {promptOpen && (
                  <div className="p-4 space-y-3">
                    <div className="flex flex-wrap gap-1.5">
                      {VIBE_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => handleRefreshPrompt(promptScope, preset)}
                          className="px-2.5 py-1 rounded-lg border border-dashed border-[#40E0D0]/30 bg-[#064E4B]/60 hover:border-[#40E0D0] text-[10px] font-mono text-[#FDF4E3]/75 hover:text-[#40E0D0] transition cursor-pointer"
                        >
                          + {preset}
                        </button>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={customVibe}
                        onChange={(e) => setCustomVibe(e.target.value)}
                        placeholder="Optional custom world theme (e.g. 'Sunlit Venetian canal workshop')..."
                        className="flex-1 px-3 py-1.5 rounded-xl bg-[#054A47] border border-[#40E0D0]/25 text-xs text-[#FDF4E3] placeholder:text-[#FDF4E3]/45 focus:outline-none focus:border-[#40E0D0]"
                      />
                      <button
                        type="button"
                        onClick={() => handleRefreshPrompt()}
                        className="px-3.5 py-1.5 rounded-xl border border-[#40E0D0]/35 bg-[#0E8B85]/80 text-xs font-mono hover:border-[#40E0D0] cursor-pointer transition"
                      >
                        Rebuild
                      </button>
                    </div>

                    <textarea
                      value={promptText}
                      onChange={(e) => setPromptText(e.target.value)}
                      rows={5}
                      className="w-full p-3 rounded-xl bg-[#054A47] border border-[#40E0D0]/20 text-xs font-mono text-[#FDF4E3]/85 leading-relaxed focus:outline-none focus:border-[#40E0D0]"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Right 4 Cols: Compact Clippings Navigator + Tabbed Inspector */}
            <div className="lg:col-span-4 space-y-5">
              {/* 1. Searchable Clippings Navigator */}
              <div className="rounded-2xl border border-[#40E0D0]/25 bg-[#075B57]/75 overflow-hidden shadow-lg">
                <div className="p-3.5 border-b border-[#40E0D0]/15 bg-[#064E4B]/55 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono uppercase tracking-wider text-[#FFB703]">
                      Clippings ({stories.length})
                    </span>
                    <div className="flex flex-wrap items-center justify-end gap-1">
                      {(
                        [
                          { id: "all" as const, label: `All (${stories.length})` },
                          { id: "unassigned" as const, label: `New (${unassignedCount})` },
                          { id: "mapped" as const, label: `On Mural (${mappedCount})` },
                          { id: "unplaced" as const, label: `Unplaced (${unplacedCount})` },
                          ...(skippedCount > 0
                            ? [{ id: "skipped" as const, label: `Skipped (${skippedCount})` }]
                            : []),
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setClippingFilter(tab.id)}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-mono transition cursor-pointer ${
                            clippingFilter === tab.id
                              ? "bg-[#40E0D0] text-[#054A47] font-semibold"
                              : "bg-[#054A47] text-[#FDF4E3]/70 hover:text-[#FDF4E3] border border-[#40E0D0]/15"
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#40E0D0]/65 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={clippingSearch}
                      onChange={(e) => setClippingSearch(e.target.value)}
                      placeholder="Filter clippings by title or repo..."
                      className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-[#054A47] border border-[#40E0D0]/20 text-xs text-[#FDF4E3] placeholder:text-[#FDF4E3]/40 focus:outline-none focus:border-[#40E0D0]"
                    />
                    {clippingSearch && (
                      <button
                        type="button"
                        onClick={() => setClippingSearch("")}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-[#FDF4E3]/50 hover:text-[#FDF4E3] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-2.5 space-y-1.5 max-h-[290px] overflow-y-auto">
                  {visibleStories.length === 0 ? (
                    <div className="py-8 text-center text-xs font-mono text-[#FDF4E3]/55">
                      No clippings match this filter.
                    </div>
                  ) : (
                    visibleStories.map(({ story, idx, pin, featuredIn }) => {
                      const isSelected = selectedStoryId === story.id;
                      const otherVolumes = featuredIn.filter((v) => v.id !== activeHero?.id);
                      return (
                        <div
                          key={story.id}
                          className={`w-full px-2.5 py-2 rounded-xl border transition flex items-start gap-2.5 ${
                            isSelected
                              ? "bg-[#0E8B85] border-[#40E0D0] text-[#FDF4E3] shadow-sm"
                              : story.is_skipped
                                ? "bg-[#054A47]/55 border-[#FDF4E3]/10 text-[#FDF4E3]/50 hover:border-[#40E0D0]/30"
                                : "bg-[#064E4B]/70 border-[#40E0D0]/12 text-[#FDF4E3]/80 hover:border-[#40E0D0]/40"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedStoryId(story.id)}
                            className="flex items-start gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <span
                              className={`mt-0.5 flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-mono font-bold shrink-0 ${
                                pin
                                  ? "bg-[#FFB703] text-[#054A47]"
                                  : "bg-[#054A47] text-[#FDF4E3]/50 border border-[#FDF4E3]/25"
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-medium truncate">
                                {story.title}
                              </div>
                              <div className="text-[10px] font-mono text-[#FDF4E3]/60 flex flex-wrap items-center gap-1.5 mt-0.5">
                                <span className="truncate max-w-[110px]">
                                  {story.repo_name}
                                </span>
                                <span>·</span>
                                {story.is_skipped ? (
                                  <span className="px-1.5 py-0.2 rounded bg-[#FDF4E3]/10 text-[#FDF4E3]/70">
                                    skipped
                                  </span>
                                ) : pin ? (
                                  <span className="text-[#40E0D0] inline-flex items-center gap-0.5">
                                    <Crosshair className="w-2.5 h-2.5" />
                                    {pin.source}
                                  </span>
                                ) : otherVolumes.length > 0 ? (
                                  <span className="px-1.5 py-0.2 rounded bg-[#40E0D0]/15 text-[#40E0D0]">
                                    In {otherVolumes.map((v) => v.label).join(", ")}
                                  </span>
                                ) : (
                                  <span className="text-[#FFB703]/85">new</span>
                                )}
                                <span>·</span>
                                <span
                                  className={
                                    story.title_ar ? "text-emerald-300" : "text-rose-200"
                                  }
                                >
                                  {story.title_ar ? "AR ✓" : "AR —"}
                                </span>
                              </div>
                            </div>
                          </button>
                          {pin && (
                            <button
                              type="button"
                              onClick={() => handleRemovePin(story.id)}
                              title="Remove beacon from this mural"
                              className="p-1 rounded-md text-[#FDF4E3]/45 hover:text-rose-200 hover:bg-rose-400/15 transition cursor-pointer shrink-0"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* 2. Tabbed Selected Clipping Inspector (Beacon & Crop | Bilingual Copy) */}
              {selectedStory && (
                <div className="rounded-2xl border border-[#40E0D0]/25 bg-[#075B57]/75 overflow-hidden shadow-lg">
                  {/* Inspector Tab Bar + Safe Delete Action */}
                  <div className="flex items-center justify-between gap-2 p-2.5 bg-[#064E4B]/60 border-b border-[#40E0D0]/15">
                    <div className="flex items-center gap-1 bg-[#054A47] p-0.5 rounded-xl border border-[#40E0D0]/20 flex-1">
                      <button
                        type="button"
                        onClick={() => setInspectorTab("beacon")}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-mono transition cursor-pointer ${
                          inspectorTab === "beacon"
                            ? "bg-[#40E0D0] text-[#054A47] font-semibold"
                            : "text-[#FDF4E3]/75 hover:text-[#FDF4E3]"
                        }`}
                      >
                        <Crosshair className="w-3.5 h-3.5" />
                        <span>Beacon &amp; Crop</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setInspectorTab("copy")}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-mono transition cursor-pointer ${
                          inspectorTab === "copy"
                            ? "bg-[#40E0D0] text-[#054A47] font-semibold"
                            : "text-[#FDF4E3]/75 hover:text-[#FDF4E3]"
                        }`}
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Copy (EN+AR)</span>
                        {isCopyDirty && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#FFB703]" />
                        )}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleToggleSkipped(selectedStory.id, !selectedStory.is_skipped)
                      }
                      disabled={Boolean(busyMessage)}
                      title={
                        selectedStory.is_skipped
                          ? "Restore clipping for future volumes"
                          : "Skip clipping (exclude from future volumes)"
                      }
                      className={`p-2 rounded-xl border text-xs transition cursor-pointer shrink-0 ${
                        selectedStory.is_skipped
                          ? "border-[#FFB703]/55 bg-[#FFB703]/15 text-[#FFB703]"
                          : "border-[#40E0D0]/15 bg-[#054A47] text-[#FDF4E3]/55 hover:text-[#FFB703] hover:border-[#FFB703]/45"
                      }`}
                    >
                      {selectedStory.is_skipped ? (
                        <RotateCcw className="w-3.5 h-3.5" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5" />
                      )}
                    </button>

                    {confirmDeleteId === selectedStory.id ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleDeleteStory(selectedStory.id)}
                          disabled={Boolean(busyMessage)}
                          className="px-2 py-1.5 rounded-lg bg-rose-500 text-white text-[10px] font-mono font-semibold hover:bg-rose-400 cursor-pointer"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-1.5 py-1.5 rounded-lg bg-[#054A47] text-[10px] font-mono text-[#FDF4E3]/70 hover:text-[#FDF4E3] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(selectedStory.id)}
                        title="Delete this clipping permanently"
                        className="p-2 rounded-xl border border-[#40E0D0]/15 bg-[#054A47] text-[#FDF4E3]/55 hover:text-rose-200 hover:border-rose-300/45 transition cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* TAB 1: Beacon & Zoom Crop */}
                  {inspectorTab === "beacon" ? (
                    <div className="p-4 space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono text-[#FDF4E3]/75 truncate">
                          #{selectedStoryIndex + 1} · {selectedStory.repo_name}
                        </span>
                        {selectedPin ? (
                          <button
                            type="button"
                            onClick={() => handleRemovePin(selectedStory.id)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-400/15 border border-rose-300/35 text-[10px] font-mono text-rose-200 hover:bg-rose-400/25 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                            <span>Unpin</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setBeacons((prev) => ({
                                ...prev,
                                [selectedStory.id]: { ...DEFAULT_PIN },
                              }))
                            }
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#40E0D0]/15 border border-[#40E0D0]/35 text-[10px] font-mono text-[#40E0D0] hover:bg-[#40E0D0]/25 cursor-pointer"
                          >
                            <MapPin className="w-3 h-3" />
                            <span>Drop at Center</span>
                          </button>
                        )}
                      </div>

                      {/* Zoom Crop Preview Window */}
                      <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-[#FDF4E3]/25 bg-[#054A47]">
                        {selectedPin && activeHero?.image_url ? (
                          <>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={activeHero.image_url}
                              alt={selectedStory.title}
                              className="w-full h-full object-cover transition-transform duration-150"
                              style={{
                                transformOrigin: `${selectedPin.x * 100}% ${selectedPin.y * 100}%`,
                                transform: `scale(${selectedPin.zoom})`,
                              }}
                            />
                            {/* Subtle center framing reticle */}
                            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                              <div className="w-6 h-6 rounded-full border border-[#FFB703]/70 flex items-center justify-center">
                                <span className="w-1 h-1 rounded-full bg-[#FFB703]" />
                              </div>
                            </div>
                          </>
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-xs font-mono text-[#FDF4E3]/55 px-5 text-center">
                            <Crosshair className="w-5 h-5 text-[#40E0D0]/60" />
                            <span>
                              Click anywhere on the mural to place a beacon for &ldquo;{selectedStory.title}&rdquo;
                            </span>
                          </div>
                        )}
                      </div>

                      {selectedPin && (
                        <>
                          {/* Zoom Slider + Quick Presets */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-[11px] font-mono text-[#FDF4E3]/75">
                              <span>Camera Zoom</span>
                              <span className="text-[#40E0D0] font-semibold">
                                {selectedPin.zoom.toFixed(2)}×
                              </span>
                            </div>
                            <input
                              type="range"
                              min={1.4}
                              max={2.6}
                              step={0.05}
                              value={selectedPin.zoom}
                              onChange={(e) => {
                                const z = Number(e.target.value);
                                setBeacons((prev) => ({
                                  ...prev,
                                  [selectedStory.id]: {
                                    ...selectedPin,
                                    zoom: z,
                                    source: "manual",
                                  },
                                }));
                              }}
                              className="w-full accent-[#40E0D0]"
                            />
                            <div className="flex items-center gap-1.5">
                              {[1.6, 2.0, 2.4].map((presetZoom) => (
                                <button
                                  key={presetZoom}
                                  type="button"
                                  onClick={() =>
                                    setBeacons((prev) => ({
                                      ...prev,
                                      [selectedStory.id]: {
                                        ...selectedPin,
                                        zoom: presetZoom,
                                        source: "manual",
                                      },
                                    }))
                                  }
                                  className={`flex-1 py-1 rounded-lg text-[10px] font-mono border transition cursor-pointer ${
                                    Math.abs(selectedPin.zoom - presetZoom) < 0.04
                                      ? "bg-[#40E0D0]/20 border-[#40E0D0] text-[#40E0D0]"
                                      : "bg-[#054A47] border-[#40E0D0]/15 text-[#FDF4E3]/70 hover:border-[#40E0D0]/40"
                                  }`}
                                >
                                  {presetZoom.toFixed(1)}×
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Precision Nudge Controls */}
                          <div className="flex items-center justify-between pt-2 border-t border-[#40E0D0]/15">
                            <span className="text-[10px] font-mono text-[#FDF4E3]/65">
                              x:{selectedPin.x.toFixed(2)} · y:{selectedPin.y.toFixed(2)} ({selectedPin.source})
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => nudgePin(selectedStory.id, -0.015, 0)}
                                className="p-1 rounded bg-[#054A47] border border-[#40E0D0]/20 hover:border-[#40E0D0] cursor-pointer"
                                title="Nudge left"
                              >
                                <ArrowLeft className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => nudgePin(selectedStory.id, 0, -0.015)}
                                className="p-1 rounded bg-[#054A47] border border-[#40E0D0]/20 hover:border-[#40E0D0] cursor-pointer"
                                title="Nudge up"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => nudgePin(selectedStory.id, 0, 0.015)}
                                className="p-1 rounded bg-[#054A47] border border-[#40E0D0]/20 hover:border-[#40E0D0] cursor-pointer"
                                title="Nudge down"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => nudgePin(selectedStory.id, 0.015, 0)}
                                className="p-1 rounded bg-[#054A47] border border-[#40E0D0]/20 hover:border-[#40E0D0] cursor-pointer"
                                title="Nudge right"
                              >
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    /* TAB 2: Bilingual Copy Editor (EN / AR Sub-Tabs) */
                    <div className="p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-1 bg-[#054A47] p-0.5 rounded-lg border border-[#40E0D0]/20">
                          <button
                            type="button"
                            onClick={() => setCopyLangTab("en")}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition cursor-pointer ${
                              copyLangTab === "en"
                                ? "bg-[#0E8B85] text-[#FDF4E3] font-semibold"
                                : "text-[#FDF4E3]/65 hover:text-[#FDF4E3]"
                            }`}
                          >
                            English
                          </button>
                          <button
                            type="button"
                            onClick={() => setCopyLangTab("ar")}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-arabic transition cursor-pointer ${
                              copyLangTab === "ar"
                                ? "bg-[#0E8B85] text-[#FFB703] font-semibold"
                                : "text-[#FDF4E3]/65 hover:text-[#FDF4E3]"
                            }`}
                          >
                            العربية
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleNormalizeStory(selectedStory.id)}
                          disabled={Boolean(busyMessage)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#FFB703]/45 bg-[#0E8B85]/80 hover:border-[#FFB703] text-[11px] font-mono text-[#FDF4E3] cursor-pointer disabled:opacity-50"
                        >
                          <Languages className="w-3 h-3 text-[#FFB703]" />
                          <span>Analyze &amp; Translate</span>
                        </button>
                      </div>

                      {copyLangTab === "en" ? (
                        <div className="space-y-2.5">
                          <div>
                            <label className="block text-[10px] font-mono uppercase text-[#FDF4E3]/65 mb-1">
                              Project Name (EN)
                            </label>
                            <input
                              type="text"
                              value={editProjectEn}
                              onChange={(e) => setEditProjectEn(e.target.value)}
                              placeholder="e.g. EMAD Defense Systems"
                              className="w-full px-2.5 py-1.5 rounded-lg bg-[#054A47] border border-[#40E0D0]/20 text-xs text-[#FDF4E3] focus:outline-none focus:border-[#40E0D0]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-mono uppercase text-[#FDF4E3]/65 mb-1">
                              Project Tagline (EN)
                            </label>
                            <input
                              type="text"
                              value={editTaglineEn}
                              onChange={(e) => setEditTaglineEn(e.target.value)}
                              placeholder="1-line description of what this project is..."
                              className="w-full px-2.5 py-1.5 rounded-lg bg-[#054A47] border border-[#40E0D0]/20 text-xs text-[#FDF4E3] focus:outline-none focus:border-[#40E0D0]"
                            />
                          </div>
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-[10px] font-mono uppercase text-[#FDF4E3]/65">
                                Headline (EN)
                              </label>
                              <span
                                className={`text-[10px] font-mono ${
                                  editTitleEn.length > 58
                                    ? "text-rose-300"
                                    : "text-[#FDF4E3]/50"
                                }`}
                              >
                                {editTitleEn.length}/58
                              </span>
                            </div>
                            <input
                              type="text"
                              value={editTitleEn}
                              onChange={(e) => setEditTitleEn(e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded-lg bg-[#054A47] border border-[#40E0D0]/20 text-xs text-[#FDF4E3] focus:outline-none focus:border-[#40E0D0]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-mono uppercase text-[#FDF4E3]/65 mb-1">
                              2-Sentence Story (EN)
                            </label>
                            <textarea
                              rows={4}
                              value={editExplEn}
                              onChange={(e) => setEditExplEn(e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded-lg bg-[#054A47] border border-[#40E0D0]/20 text-xs text-[#FDF4E3]/90 leading-relaxed focus:outline-none focus:border-[#40E0D0]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-mono uppercase text-[#FDF4E3]/65 mb-1">
                              Highlights (EN, 1 per line)
                            </label>
                            <textarea
                              rows={3}
                              value={editHighlightsEn}
                              onChange={(e) => setEditHighlightsEn(e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded-lg bg-[#054A47] border border-[#40E0D0]/20 text-xs text-[#FDF4E3]/90 leading-relaxed focus:outline-none focus:border-[#40E0D0]"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2.5" dir="rtl">
                          <div>
                            <label className="block text-[11px] font-arabic text-[#FFB703] mb-1">
                              اسم المشروع (AR)
                            </label>
                            <input
                              type="text"
                              value={editProjectAr}
                              onChange={(e) => setEditProjectAr(e.target.value)}
                              placeholder="مثلاً: أنظمة عماد الدفاعية"
                              className="w-full px-2.5 py-1.5 rounded-lg bg-[#054A47] border border-[#40E0D0]/20 text-xs font-arabic text-[#FDF4E3] focus:outline-none focus:border-[#40E0D0]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-arabic text-[#FFB703] mb-1">
                              نبذة المشروع (AR)
                            </label>
                            <input
                              type="text"
                              value={editTaglineAr}
                              onChange={(e) => setEditTaglineAr(e.target.value)}
                              placeholder="سطر مختصر يشرح المشروع..."
                              className="w-full px-2.5 py-1.5 rounded-lg bg-[#054A47] border border-[#40E0D0]/20 text-xs font-arabic text-[#FDF4E3] placeholder:text-[#FDF4E3]/40 focus:outline-none focus:border-[#40E0D0]"
                            />
                          </div>
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-[11px] font-arabic text-[#FFB703]">
                                العنوان بالعربية
                              </label>
                              <span
                                className={`text-[10px] font-mono ${
                                  editTitleAr.length > 62
                                    ? "text-rose-300"
                                    : "text-[#FDF4E3]/50"
                                }`}
                              >
                                {editTitleAr.length}/62
                              </span>
                            </div>
                            <input
                              type="text"
                              value={editTitleAr}
                              onChange={(e) => setEditTitleAr(e.target.value)}
                              placeholder="عنوان القصاصة بالعربية..."
                              className="w-full px-2.5 py-1.5 rounded-lg bg-[#054A47] border border-[#40E0D0]/20 text-xs font-arabic text-[#FDF4E3] placeholder:text-[#FDF4E3]/40 focus:outline-none focus:border-[#40E0D0]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-arabic text-[#FFB703] mb-1">
                              الوصف بالعربية
                            </label>
                            <textarea
                              rows={4}
                              value={editExplAr}
                              onChange={(e) => setEditExplAr(e.target.value)}
                              placeholder="شرح القصاصة بالعربية..."
                              className="w-full px-2.5 py-1.5 rounded-lg bg-[#054A47] border border-[#40E0D0]/20 text-xs font-arabic text-[#FDF4E3]/90 leading-relaxed placeholder:text-[#FDF4E3]/40 focus:outline-none focus:border-[#40E0D0]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-arabic text-[#FFB703] mb-1">
                              أبرز النقاط (سطر لكل نقطة)
                            </label>
                            <textarea
                              rows={3}
                              value={editHighlightsAr}
                              onChange={(e) => setEditHighlightsAr(e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded-lg bg-[#054A47] border border-[#40E0D0]/20 text-xs font-arabic text-[#FDF4E3]/90 leading-relaxed focus:outline-none focus:border-[#40E0D0]"
                            />
                          </div>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={handleSaveStoryCopy}
                        disabled={Boolean(busyMessage)}
                        className={`w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl font-semibold text-xs font-mono transition cursor-pointer disabled:opacity-50 ${
                          isCopyDirty
                            ? "bg-[#40E0D0] text-[#054A47] hover:opacity-90 shadow-md shadow-[#40E0D0]/20"
                            : "bg-[#054A47] text-[#FDF4E3]/65 border border-[#40E0D0]/20 hover:border-[#40E0D0]/50"
                        }`}
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{isCopyDirty ? "Save Bilingual Copy" : "Copy Saved"}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* AI Auto-Build & Manual New Volume Modal */}
      <NewVolumeModal
        open={newVolumeOpen}
        stories={stories}
        heroes={heroes}
        initialFile={droppedFile}
        initialMode={newVolumeMode}
        onClose={() => {
          setNewVolumeOpen(false);
          setDroppedFile(null);
        }}
        onCreated={(hero, storage, locatorProvider) => {
          setHeroes((prev) => [hero, ...prev]);
          syncHeroIntoEditor(hero);
          showToast(
            `Created ${hero.volume_label || `Vol. ${hero.version}`} (${storage}) · Beacons via ${locatorProvider}`
          );
        }}
      />
    </div>
  );
}
