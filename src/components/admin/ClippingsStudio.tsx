"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  Check,
  Copy,
  Crosshair,
  Eye,
  Languages,
  Lock,
  LogOut,
  Save,
  Sparkles,
  Upload,
  Wand2,
} from "lucide-react";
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

  const fetchAdminData = useCallback(
    async (vibeOverride?: string) => {
      const q = vibeOverride?.trim()
        ? `?vibe=${encodeURIComponent(vibeOverride.trim())}`
        : "";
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

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingStoryRef.current) return;
    updatePinCoords(draggingStoryRef.current, e.clientX, e.clientY);
  };

  const handleCanvasPointerUp = () => {
    draggingStoryRef.current = null;
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!selectedStoryId) return;
    if ((e.target as HTMLElement).dataset.pin === "true") return;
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
          : "Saved draft beacons."
      );
    } catch {
      showToast("Error saving changes.");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleAutoLocate = async () => {
    if (!activeHero) return;
    setBusyMessage("Running Vision Auto-Locator...");
    try {
      const res = await fetch("/api/admin/clippings/locate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ heroId: activeHero.id, preserveManual: false }),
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
      showToast(
        `Uploaded (${json.storage}) · Beacons via ${json.locatorProvider}`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleRefreshPrompt = async () => {
    setBusyMessage("Updating Creative Director prompt...");
    try {
      await fetchAdminData(customVibe);
      showToast("Prompt updated with your vibe.");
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

  // Unauthenticated gate
  if (!authed) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0B7A75] via-[#0D837E] to-[#086561] text-[#FDF4E3] flex items-center justify-center p-6">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md rounded-2xl border border-[#40E0D0]/30 bg-[#096E69]/80 backdrop-blur-md p-8 space-y-5 shadow-2xl"
        >
          <div className="flex items-center gap-2.5 text-[#40E0D0]">
            <Lock className="w-5 h-5" />
            <span className="text-xs font-mono uppercase tracking-[0.2em]">
              SalehSpace · Private Studio
            </span>
          </div>
          <h1 className="text-2xl font-bold serif">Clippings Beacon Studio</h1>
          <p className="text-sm text-[#FDF4E3]/75">
            Enter your admin passcode to manage murals, drag beacon pins, and publish Volumes.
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

  const selectedStory = stories.find((s) => s.id === selectedStoryId) ?? null;
  const selectedPin = selectedStoryId ? beacons[selectedStoryId] ?? null : null;

  return (
    <div className="h-dvh overflow-y-auto bg-gradient-to-br from-[#0B7A75] via-[#0D837E] to-[#086561] text-[#FDF4E3] flex flex-col">
      {/* Top Studio Header */}
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 border-b border-[#40E0D0]/20 bg-[#096B67]/90 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Link
            href="/en"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-[#FDF4E3]/80 hover:text-[#40E0D0] transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Site</span>
          </Link>
          <span className="opacity-30">|</span>
          <nav className="flex items-center gap-1 bg-[#075B57] p-0.5 rounded-lg border border-[#40E0D0]/25">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-mono bg-[#40E0D0] text-[#054A47] font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Clippings Studio</span>
            </span>
            <Link
              href="/en/admin/stats"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-mono text-[#FDF4E3]/80 hover:text-[#40E0D0] transition"
            >
              <BarChart3 className="w-3.5 h-3.5 text-[#FFB703]" />
              <span>Stats</span>
            </Link>
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Volume Selector */}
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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#FFB703]/45 bg-[#0E8B85]/70 hover:border-[#FFB703] text-xs font-mono cursor-pointer disabled:opacity-50"
          >
            <Languages className="w-3.5 h-3.5 text-[#FFB703]" />
            <span>Normalize All (EN+AR)</span>
          </button>

          <button
            type="button"
            onClick={handleAutoLocate}
            disabled={!activeHero || Boolean(busyMessage)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#40E0D0]/35 bg-[#0E8B85]/70 hover:border-[#40E0D0] text-xs font-mono cursor-pointer disabled:opacity-50"
          >
            <Wand2 className="w-3.5 h-3.5 text-[#FFB703]" />
            <span>Auto-Detect Beacons</span>
          </button>

          <button
            type="button"
            onClick={() => handleSave()}
            disabled={!activeHero || Boolean(busyMessage)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#FDF4E3]/30 bg-[#0E8B85] hover:border-[#FDF4E3] text-xs font-mono cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>

          <button
            type="button"
            onClick={() => handleSave("published")}
            disabled={!activeHero || Boolean(busyMessage)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#40E0D0] text-[#054A47] font-semibold text-xs font-mono hover:opacity-90 cursor-pointer disabled:opacity-50"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Publish Live</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            className="p-1.5 rounded-lg border border-[#40E0D0]/20 hover:border-rose-300 text-[#FDF4E3]/70 hover:text-rose-200 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Status / Toast Banner */}
      {(busyMessage || toast) && (
        <div className="px-6 py-2 bg-[#075B57] border-b border-[#40E0D0]/25 text-xs font-mono text-[#40E0D0] flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 animate-pulse" />
          <span>{busyMessage || toast}</span>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 max-w-[1600px] w-full mx-auto">
        {/* Left 8 Cols: Interactive 16:9 Draggable Pin Canvas + Upload Dropzone */}
        <div className="lg:col-span-8 space-y-4">
          {/* Volume Label + Status Bar */}
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={volumeLabel}
              onChange={(e) => setVolumeLabel(e.target.value)}
              placeholder="Volume Label (e.g. Vol. 1 · Jumada I 1448)"
              className="flex-1 min-w-[220px] px-3 py-1.5 rounded-lg bg-[#075B57]/80 border border-[#40E0D0]/25 text-sm text-[#FDF4E3] focus:outline-none focus:border-[#40E0D0]"
            />
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as HeroStatus)}
              className="px-3 py-1.5 rounded-lg bg-[#075B57]/80 border border-[#40E0D0]/25 text-xs font-mono text-[#FDF4E3]"
            >
              <option value="draft">Draft (hidden)</option>
              <option value="published">Published (live)</option>
              <option value="archived">Archived</option>
            </select>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-[#40E0D0]/50 bg-[#0E8B85]/50 hover:bg-[#0E8B85]/80 text-xs font-mono cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-[#FFB703]" />
              <span>Upload New Mural</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(file);
                  e.target.value = "";
                }}
              />
            </label>
          </div>

          {/* Interactive 16:9 Canvas */}
          <div className="rounded-2xl p-2 bg-[#FDF4E3]/15 border border-[#FDF4E3]/30 shadow-xl">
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
                <div className="w-full h-full flex items-center justify-center text-sm font-mono text-[#FDF4E3]/60">
                  Upload a 16:9 panoramic mural to begin placing beacons.
                </div>
              )}

              {/* Draggable Beacon Pins */}
              {stories.map((story, idx) => {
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
                    className={`absolute -translate-x-1/2 -translate-y-1/2 group cursor-grab active:cursor-grabbing z-10 ${
                      isSelected ? "z-20" : ""
                    }`}
                  >
                    <span
                      className={`flex items-center justify-center w-7 h-7 rounded-full text-[11px] font-mono font-bold shadow-lg border-2 transition-transform ${
                        isSelected
                          ? "bg-[#FFB703] text-[#054A47] border-[#FDF8EE] scale-125"
                          : "bg-[#096E69]/90 text-[#FDF4E3] border-[#40E0D0] hover:scale-110"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-8 whitespace-nowrap px-2 py-0.5 rounded bg-[#075B57]/95 border border-[#40E0D0]/40 text-[10px] font-mono text-[#FDF4E3] opacity-0 group-hover:opacity-100 transition-opacity">
                      {story.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-xs font-mono text-[#FDF4E3]/70">
            Tip: Select a clipping on the right, then <strong>click anywhere on the drawing</strong> or{" "}
            <strong>drag its numbered pin</strong> to place it dead-center.
          </p>

          {/* Creative Director Prompt Builder (for free manual generation in Gemini/ChatGPT) */}
          <div className="rounded-xl border border-[#40E0D0]/25 bg-[#075B57]/60 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono uppercase tracking-wider text-[#FFB703]">
                Creative Director Prompt (Copy → Gemini / ChatGPT → Upload)
              </span>
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0E8B85] border border-[#40E0D0]/30 text-xs font-mono hover:border-[#40E0D0] cursor-pointer"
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
            <div className="flex gap-2">
              <input
                type="text"
                value={customVibe}
                onChange={(e) => setCustomVibe(e.target.value)}
                placeholder="Optional custom world theme (e.g. 'Sunlit Venetian canal workshop' or 'Golden hour train station')..."
                className="flex-1 px-3 py-1.5 rounded-lg bg-[#064E4B] border border-[#40E0D0]/25 text-xs text-[#FDF4E3] placeholder:text-[#FDF4E3]/45 focus:outline-none focus:border-[#40E0D0]"
              />
              <button
                type="button"
                onClick={handleRefreshPrompt}
                className="px-3 py-1.5 rounded-lg border border-[#40E0D0]/30 bg-[#0E8B85]/70 text-xs font-mono hover:border-[#40E0D0] cursor-pointer"
              >
                Rebuild
              </button>
            </div>
            <textarea
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              rows={5}
              className="w-full p-3 rounded-lg bg-[#064E4B] border border-[#40E0D0]/20 text-xs font-mono text-[#FDF4E3]/85 leading-relaxed focus:outline-none focus:border-[#40E0D0]"
            />
          </div>
        </div>

        {/* Right 4 Cols: Clipping Pin List + Live Zoom Crop Preview */}
        <div className="lg:col-span-4 space-y-4">
          {/* Live Zoom Preview for Selected Pin */}
          {selectedStory && activeHero?.image_url && (
            <div className="rounded-xl border border-[#40E0D0]/25 bg-[#075B57]/70 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-[#40E0D0]">
                  Zoom Crop Preview
                </span>
                {selectedPin && (
                  <span className="text-[10px] font-mono text-[#FDF4E3]/70">
                    x:{selectedPin.x.toFixed(2)} · y:{selectedPin.y.toFixed(2)} ·{" "}
                    {selectedPin.zoom.toFixed(2)}× ({selectedPin.source})
                  </span>
                )}
              </div>

              <div className="relative w-full aspect-video rounded-lg overflow-hidden border border-[#FDF4E3]/25 bg-[#054A47]">
                {selectedPin ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={activeHero.image_url}
                    alt={selectedStory.title}
                    className="w-full h-full object-cover transition-transform duration-150"
                    style={{
                      transformOrigin: `${selectedPin.x * 100}% ${selectedPin.y * 100}%`,
                      transform: `scale(${selectedPin.zoom})`,
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs font-mono text-[#FDF4E3]/60 px-4 text-center">
                    Click on the mural to place a beacon for &ldquo;{selectedStory.title}&rdquo;
                  </div>
                )}
              </div>

              {selectedPin && (
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-[#FDF4E3]/75">Zoom</span>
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
                    className="flex-1 accent-[#40E0D0]"
                  />
                  <span className="text-xs font-mono w-10 text-right">
                    {selectedPin.zoom.toFixed(2)}×
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Clippings List */}
          <div className="rounded-xl border border-[#40E0D0]/25 bg-[#075B57]/70 p-4 space-y-2">
            <div className="flex items-center justify-between pb-1">
              <span className="text-xs font-mono uppercase tracking-wider text-[#FFB703]">
                Clippings ({stories.length})
              </span>
              <span className="text-[10px] font-mono text-[#FDF4E3]/60">
                {Object.keys(beacons).length} mapped
              </span>
            </div>

            <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
              {stories.map((story, idx) => {
                const pin = beacons[story.id];
                const isSelected = selectedStoryId === story.id;
                return (
                  <button
                    key={story.id}
                    type="button"
                    onClick={() => setSelectedStoryId(story.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg border transition flex items-start gap-2.5 cursor-pointer ${
                      isSelected
                        ? "bg-[#0E8B85] border-[#40E0D0] text-[#FDF4E3]"
                        : "bg-[#064E4B]/70 border-[#40E0D0]/15 text-[#FDF4E3]/80 hover:border-[#40E0D0]/40"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-mono font-bold shrink-0 ${
                        pin
                          ? "bg-[#FFB703] text-[#054A47]"
                          : "bg-[#075B57] text-[#FDF4E3]/50 border border-[#FDF4E3]/25"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium truncate">{story.title}</div>
                      <div className="text-[10px] font-mono text-[#FDF4E3]/60 flex items-center gap-1.5">
                        <span>{story.repo_name}</span>
                        <span>·</span>
                        {pin ? (
                          <span className="text-[#40E0D0] inline-flex items-center gap-0.5">
                            <Crosshair className="w-2.5 h-2.5" />
                            {pin.source}
                          </span>
                        ) : (
                          <span className="text-amber-200">unplaced</span>
                        )}
                        <span>·</span>
                        <span className={story.title_ar ? "text-emerald-300" : "text-rose-200"}>
                          {story.title_ar ? "AR ✓" : "AR —"}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bilingual Content Editor (EN + AR) for Selected Clipping */}
          {selectedStory && (
            <div className="rounded-xl border border-[#40E0D0]/25 bg-[#075B57]/70 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono uppercase tracking-wider text-[#40E0D0]">
                  Bilingual Copy (EN + AR)
                </span>
                <button
                  type="button"
                  onClick={() => handleNormalizeStory(selectedStory.id)}
                  disabled={Boolean(busyMessage)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#FFB703]/45 bg-[#0E8B85]/80 hover:border-[#FFB703] text-[11px] font-mono text-[#FDF4E3] cursor-pointer disabled:opacity-50"
                >
                  <Languages className="w-3 h-3 text-[#FFB703]" />
                  <span>Analyze Repo &amp; Translate</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#FDF4E3]/65 mb-1">
                    Project (EN)
                  </label>
                  <input
                    type="text"
                    value={editProjectEn}
                    onChange={(e) => setEditProjectEn(e.target.value)}
                    placeholder="e.g. EMAD"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#064E4B] border border-[#40E0D0]/20 text-xs text-[#FDF4E3] focus:outline-none focus:border-[#40E0D0]"
                  />
                </div>
                <div dir="rtl">
                  <label className="block text-[11px] font-arabic text-[#FFB703] mb-1">
                    المشروع (AR)
                  </label>
                  <input
                    type="text"
                    value={editProjectAr}
                    onChange={(e) => setEditProjectAr(e.target.value)}
                    placeholder="مثلاً: عماد"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#064E4B] border border-[#40E0D0]/20 text-xs font-arabic text-[#FDF4E3] focus:outline-none focus:border-[#40E0D0]"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-mono uppercase text-[#FDF4E3]/65">
                  Project Tagline (EN)
                </label>
                <input
                  type="text"
                  value={editTaglineEn}
                  onChange={(e) => setEditTaglineEn(e.target.value)}
                  placeholder="1-line description of what this project is..."
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#064E4B] border border-[#40E0D0]/20 text-xs text-[#FDF4E3] focus:outline-none focus:border-[#40E0D0]"
                />
                <label className="block text-[10px] font-mono uppercase text-[#FDF4E3]/65">
                  English Title
                </label>
                <input
                  type="text"
                  value={editTitleEn}
                  onChange={(e) => setEditTitleEn(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#064E4B] border border-[#40E0D0]/20 text-xs text-[#FDF4E3] focus:outline-none focus:border-[#40E0D0]"
                />
                <label className="block text-[10px] font-mono uppercase text-[#FDF4E3]/65">
                  English Explanation
                </label>
                <textarea
                  rows={3}
                  value={editExplEn}
                  onChange={(e) => setEditExplEn(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#064E4B] border border-[#40E0D0]/20 text-xs text-[#FDF4E3]/90 leading-relaxed focus:outline-none focus:border-[#40E0D0]"
                />
                <label className="block text-[10px] font-mono uppercase text-[#FDF4E3]/65">
                  Highlights (EN, 1 per line)
                </label>
                <textarea
                  rows={3}
                  value={editHighlightsEn}
                  onChange={(e) => setEditHighlightsEn(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#064E4B] border border-[#40E0D0]/20 text-xs text-[#FDF4E3]/90 leading-relaxed focus:outline-none focus:border-[#40E0D0]"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-[#40E0D0]/15" dir="rtl">
                <label className="block text-[11px] font-arabic text-[#FFB703]">
                  نبذة المشروع (AR)
                </label>
                <input
                  type="text"
                  value={editTaglineAr}
                  onChange={(e) => setEditTaglineAr(e.target.value)}
                  placeholder="سطر مختصر يشرح المشروع..."
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#064E4B] border border-[#40E0D0]/20 text-xs font-arabic text-[#FDF4E3] placeholder:text-[#FDF4E3]/40 focus:outline-none focus:border-[#40E0D0]"
                />
                <label className="block text-[11px] font-arabic text-[#FFB703]">
                  العنوان بالعربية
                </label>
                <input
                  type="text"
                  value={editTitleAr}
                  onChange={(e) => setEditTitleAr(e.target.value)}
                  placeholder="عنوان القصاصة بالعربية..."
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#064E4B] border border-[#40E0D0]/20 text-xs font-arabic text-[#FDF4E3] placeholder:text-[#FDF4E3]/40 focus:outline-none focus:border-[#40E0D0]"
                />
                <label className="block text-[11px] font-arabic text-[#FFB703]">
                  الوصف بالعربية
                </label>
                <textarea
                  rows={3}
                  value={editExplAr}
                  onChange={(e) => setEditExplAr(e.target.value)}
                  placeholder="شرح القصاصة بالعربية..."
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#064E4B] border border-[#40E0D0]/20 text-xs font-arabic text-[#FDF4E3]/90 leading-relaxed placeholder:text-[#FDF4E3]/40 focus:outline-none focus:border-[#40E0D0]"
                />
                <label className="block text-[11px] font-arabic text-[#FFB703]">
                  أبرز النقاط (سطر لكل نقطة)
                </label>
                <textarea
                  rows={3}
                  value={editHighlightsAr}
                  onChange={(e) => setEditHighlightsAr(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#064E4B] border border-[#40E0D0]/20 text-xs font-arabic text-[#FDF4E3]/90 leading-relaxed focus:outline-none focus:border-[#40E0D0]"
                />
              </div>

              <button
                type="button"
                onClick={handleSaveStoryCopy}
                disabled={Boolean(busyMessage)}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#40E0D0] text-[#054A47] font-semibold text-xs font-mono hover:opacity-90 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Bilingual Copy</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
