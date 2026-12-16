import "server-only";

import { locateBeaconsWithVision } from "./beaconLocator";
import {
  fetchCommitContext,
  fetchGithubRepoContext,
  normalizeAndTranslateClipping,
  type RepoContextSummary,
} from "./clippingEnricher";
import {
  createHeroVolumeSnapshot,
  getAdminClippingsData,
  updateCommitStoryContent,
} from "./commitStories";
import type {
  BeaconMap,
  CommitStory,
  HeroSnapshot,
  HeroStatus,
} from "./commitStoryTypes";
import { getR2Config, storeStoryImage } from "./storyStorage";

const FULL_BLEED_LIGNE_CLAIRE_STYLE = [
  "Joyful, optimistic, adult editorial illustration in the style of The New Yorker, Monocle magazine, and refined French ligne claire hand-drawn ink linework with warm sunlit watercolor and gouache washes.",
  "Harmonious sunlit palette: luminous teal (#0B7A75), bright turquoise (#40E0D0), warm cream and ivory highlights (#FDF8EE), warm honey gold (#FFB703), warm sand, and soft terracotta (#E07A5F) with crisp fine ink lines.",
  "Full-bleed 4:3 composition extending 100% edge-to-edge with ZERO white/ivory border, ZERO frame, ZERO paper margin, NO floating islands, and NO 3D renders.",
  "Strictly ZERO text, ZERO letters, ZERO numbers, ZERO compass letters (N/E/S/W), ZERO labels, ZERO signs, and ZERO watermarks anywhere in the image.",
].join(" ");

interface CandidateConcept {
  label: "A" | "B" | "C";
  conceptName: string;
  setting: string;
  prompt: string;
}

interface GeneratedCandidate {
  concept: CandidateConcept;
  bytes: Buffer;
  mimeType: string;
  ext: "png" | "jpg" | "webp";
  provider: string;
}

export interface CandidateCritiqueItem {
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

export interface BuildNextVolumeOptions {
  volumeLabel?: string | null;
  customVibe?: string | null;
  storyIds?: string[];
  maxStories?: number;
  candidateCount?: number;
  normalizeMissingAr?: boolean;
  status?: HeroStatus;
  allowFallback?: boolean;
}

export interface BuildNextVolumeResult {
  ok: true;
  hero: HeroSnapshot;
  storage: "r2" | "local";
  imageProvider: string;
  critiqueProvider: string;
  locatorProvider: string;
  fallbackSkipped: boolean;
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

function detectImageType(
  buf: Buffer
): { mimeType: string; ext: "png" | "jpg" | "webp" } {
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mimeType: "image/jpeg", ext: "jpg" };
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mimeType: "image/webp", ext: "webp" };
  }
  return { mimeType: "image/png", ext: "png" };
}

function buildFeaturedVolumesMap(
  heroes: HeroSnapshot[],
  stories: CommitStory[]
): Map<string, number[]> {
  const map = new Map<string, number[]>();
  const activeHeroes = heroes.filter((h) => h.status !== "archived");
  for (const h of activeHeroes) {
    const beaconIds = new Set(Object.keys(h.beacons || {}));
    for (const s of stories) {
      if (beaconIds.has(s.id) || s.volume_id === h.id) {
        const list = map.get(s.id) ?? [];
        if (!list.includes(h.version)) list.push(h.version);
        map.set(s.id, list);
      }
    }
  }
  return map;
}

function buildThreeCandidateConcepts(
  stories: CommitStory[],
  customVibe?: string | null,
  count = 3
): CandidateConcept[] {
  const landmarkList = stories
    .map(
      (s, i) =>
        `${i + 1}. [${s.project_name || s.repo_name}] ${s.title} — ${
          s.hero_landmark || s.explanation.slice(0, 140)
        }`
    )
    .join("\n");

  const baseSettings: Array<{
    label: "A" | "B" | "C";
    conceptName: string;
    setting: string;
  }> = [
    {
      label: "A",
      conceptName: customVibe?.trim()
        ? `Custom: ${customVibe.trim().slice(0, 48)}`
        : "Sunlit Coastal Terraces & Harbor Promenades",
      setting: customVibe?.trim()
        ? `${customVibe.trim()} — arranged with wide spatial separation across distinct terraces, courtyards, and skyline pockets so every landmark sits in its own readable zone.`
        : "A sunlit Mediterranean-meets-Arabian coastal hillside descending in wide terraced plazas toward a turquoise harbor, with distinct pavilions, arched promenades, hilltop observatories, and bright studio workshops.",
    },
    {
      label: "B",
      conceptName: "Grand Architectural Courtyard & Canal Citadel",
      setting:
        "A grand sunlit architectural citadel woven with turquoise canals, limestone arched bridges, a central glass-domed gateway pavilion, upper-ridge observatory domes, a coastal rail terrace, and open-air drafting & craft studios.",
    },
    {
      label: "C",
      conceptName: "Highland Observatory Ridge & Garden Viaduct",
      setting:
        "A sweeping highland ridge and botanical garden valley linked by a graceful turquoise-and-sand viaduct, sunlit stone watchtowers, terraced courtyard workshops, glass transit halls, and open skyways above the sea.",
    },
  ];

  return baseSettings.slice(0, Math.max(1, Math.min(3, count))).map((item) => ({
    ...item,
    prompt: [
      FULL_BLEED_LIGNE_CLAIRE_STYLE,
      `World Setting (${item.conceptName}): ${item.setting}`,
      `Spread these ${stories.length} real engineering creations evenly across distinct, well-separated visual pockets of the 4:3 scene (upper-left, mid-left, lower-left, upper-center, center, upper-right, mid-right, lower-right) so each landmark can be zoomed cleanly at 2.0x without crowding or overlapping:`,
      landmarkList,
      "Keep all artwork strictly text-free (no signs, no map words, no compass letters, no numbers) and full-bleed to all four edges.",
    ].join("\n\n"),
  }));
}

async function generateImageWithGemini(prompt: string): Promise<{
  bytes: Buffer;
  provider: string;
}> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured.");

  const model = process.env.GEMINI_IMAGE_MODEL?.trim() || "gemini-2.5-flash-image";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseModalities: ["IMAGE"],
        imageConfig: {
          aspectRatio: "4:3",
        },
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Gemini Image API (${res.status}): ${errText.slice(0, 260)}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          inlineData?: { data?: string };
          inline_data?: { data?: string };
        }>;
      };
    }>;
  };

  for (const cand of data.candidates || []) {
    for (const part of cand.content?.parts || []) {
      const b64 = part.inlineData?.data || part.inline_data?.data;
      if (b64) {
        return { bytes: Buffer.from(b64, "base64"), provider: `gemini:${model}` };
      }
    }
  }

  throw new Error("Gemini Image API returned no image bytes.");
}

async function generateImageWithOpenAI(prompt: string): Promise<{
  bytes: Buffer;
  provider: string;
}> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) throw new Error("OPENAI_API_KEY is not configured.");

  const base =
    process.env.OPENAI_BASE_URL?.replace(/\/+$/, "") || "https://api.openai.com/v1";
  const model = process.env.OPENAI_IMAGE_MODEL?.trim() || "gpt-image-1";

  const res = await fetch(`${base}/images/generations`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      prompt,
      size: "1536x1024",
      quality: "medium",
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`OpenAI Image API (${res.status}): ${errText.slice(0, 260)}`);
  }

  const data = (await res.json()) as {
    data?: Array<{ b64_json?: string; url?: string }>;
  };
  const item = data.data?.[0];
  if (item?.b64_json) {
    return { bytes: Buffer.from(item.b64_json, "base64"), provider: `openai:${model}` };
  }
  if (item?.url) {
    const imgRes = await fetch(item.url);
    if (!imgRes.ok) throw new Error(`Failed to fetch OpenAI image (${imgRes.status})`);
    return {
      bytes: Buffer.from(await imgRes.arrayBuffer()),
      provider: `openai:${model}`,
    };
  }
  throw new Error("OpenAI Image API returned no image data.");
}

async function generateSingleCandidate(
  concept: CandidateConcept
): Promise<GeneratedCandidate> {
  const errors: string[] = [];

  if (process.env.GEMINI_API_KEY?.trim()) {
    try {
      const res = await generateImageWithGemini(concept.prompt);
      const detected = detectImageType(res.bytes);
      return {
        concept,
        bytes: res.bytes,
        mimeType: detected.mimeType,
        ext: detected.ext,
        provider: res.provider,
      };
    } catch (err) {
      errors.push(err instanceof Error ? err.message : "Gemini image failed");
    }
  }

  if (process.env.OPENAI_API_KEY?.trim()) {
    try {
      const res = await generateImageWithOpenAI(concept.prompt);
      const detected = detectImageType(res.bytes);
      return {
        concept,
        bytes: res.bytes,
        mimeType: detected.mimeType,
        ext: detected.ext,
        provider: res.provider,
      };
    } catch (err) {
      errors.push(err instanceof Error ? err.message : "OpenAI image failed");
    }
  }

  throw new Error(
    errors.length > 0
      ? errors.join(" | ")
      : "No image generation API key (GEMINI_API_KEY or OPENAI_API_KEY) is configured."
  );
}

interface RawVisionCritique {
  winner_label?: string;
  candidates?: Array<{
    label?: string;
    landmark_separation?: number;
    artifact_cleanliness?: number;
    zoom_readability?: number;
    series_continuity?: number;
    has_text_artifacts?: boolean;
    verdict?: string;
  }>;
}

async function critiqueCandidatesWithVision(
  generated: GeneratedCandidate[],
  storyCount: number
): Promise<{
  winnerLabel: "A" | "B" | "C";
  provider: string;
  byLabel: Map<"A" | "B" | "C", Omit<CandidateCritiqueItem, "conceptName" | "generated" | "isWinner">>;
}> {
  if (generated.length === 1) {
    const only = generated[0];
    const map = new Map<
      "A" | "B" | "C",
      Omit<CandidateCritiqueItem, "conceptName" | "generated" | "isWinner">
    >();
    map.set(only.concept.label, {
      label: only.concept.label,
      hasTextArtifacts: false,
      totalScore: 34,
      scores: {
        landmarkSeparation: 8,
        artifactCleanliness: 9,
        zoomReadability: 8,
        seriesContinuity: 9,
      },
      verdict: "Selected as the sole generated candidate.",
    });
    return { winnerLabel: only.concept.label, provider: "single-candidate", byLabel: map };
  }

  const labelsList = generated
    .map((g) => `Candidate ${g.concept.label}: ${g.concept.conceptName}`)
    .join("\n");

  const critiquePrompt = `You are the Creative Director for SalehSpace Living Murals.
You are inspecting ${generated.length} candidate 4:3 ligne-claire murals (provided in order: ${generated
    .map((g) => `Candidate ${g.concept.label}`)
    .join(", ")}) designed to hold ${storyCount} interactive beacons on mobile portrait (~393px) and desktop.

Candidates:
${labelsList}

Score EVERY candidate from 1 to 10 on:
1. landmark_separation: Do distinct landmarks have clean spatial separation so ${storyCount} pins won't overlap on mobile?
2. artifact_cleanliness: Strictly ZERO stray text, fake map lettering, compass letters (N/E/S/W), numbers, or visual distortions. Set has_text_artifacts=true if ANY letters, words, or numbers appear.
3. zoom_readability: Will individual pockets look crisp and framed well at 2.0x–2.2x zoom?
4. series_continuity: Sunlit teal/turquoise/warm-sand/ivory ligne-claire editorial polish and edge-to-edge composition.

CRITICAL RULE: Strongly prefer candidates with has_text_artifacts=false. Pick the strongest overall winner_label (${generated
    .map((g) => `"${g.concept.label}"`)
    .join(" | ")}).

Return STRICT JSON ONLY:
{
  "winner_label": "B",
  "candidates": [
    {
      "label": "A",
      "landmark_separation": 8,
      "artifact_cleanliness": 9,
      "zoom_readability": 8,
      "series_continuity": 8,
      "has_text_artifacts": false,
      "verdict": "1 concise sentence explaining strengths/weaknesses"
    }
  ]
}`;

  let parsed: RawVisionCritique | null = null;
  let provider = "heuristic-first";

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    try {
      const model = process.env.GEMINI_VISION_MODEL?.trim() || "gemini-2.5-flash";
      const parts: Array<
        { inlineData: { mimeType: string; data: string } } | { text: string }
      > = [];
      for (const g of generated) {
        parts.push({ text: `Image for Candidate ${g.concept.label} (${g.concept.conceptName}):` });
        parts.push({
          inlineData: {
            mimeType: g.mimeType,
            data: g.bytes.toString("base64"),
          },
        });
      }
      parts.push({ text: critiquePrompt });

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.1,
            },
          }),
        }
      );

      if (res.ok) {
        const payload = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          parsed = JSON.parse(text) as RawVisionCritique;
          provider = `gemini:${model}`;
        }
      }
    } catch (err) {
      console.warn("Gemini Vision critique failed, trying OpenAI fallback:", err);
    }
  }

  if (!parsed && process.env.OPENAI_API_KEY?.trim()) {
    try {
      const base =
        process.env.OPENAI_BASE_URL?.replace(/\/+$/, "") || "https://api.openai.com/v1";
      const model = process.env.OPENAI_VISION_MODEL?.trim() || "gpt-4o-mini";
      const content: Array<
        | { type: "text"; text: string }
        | { type: "image_url"; image_url: { url: string } }
      > = [{ type: "text", text: critiquePrompt }];
      for (const g of generated) {
        content.push({
          type: "text",
          text: `Candidate ${g.concept.label} (${g.concept.conceptName}):`,
        });
        content.push({
          type: "image_url",
          image_url: { url: `data:${g.mimeType};base64,${g.bytes.toString("base64")}` },
        });
      }

      const res = await fetch(`${base}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY.trim()}`,
        },
        body: JSON.stringify({
          model,
          response_format: { type: "json_object" },
          temperature: 0.1,
          messages: [{ role: "user", content }],
        }),
      });
      if (res.ok) {
        const payload = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const text = payload?.choices?.[0]?.message?.content;
        if (text) {
          parsed = JSON.parse(text) as RawVisionCritique;
          provider = `openai:${model}`;
        }
      }
    } catch (err) {
      console.warn("OpenAI Vision critique failed:", err);
    }
  }

  const byLabel = new Map<
    "A" | "B" | "C",
    Omit<CandidateCritiqueItem, "conceptName" | "generated" | "isWinner">
  >();

  const clampScore = (v: unknown, fallback = 7) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(1, Math.min(10, Math.round(n)));
  };

  for (const g of generated) {
    const found = parsed?.candidates?.find(
      (c) => String(c.label || "").trim().toUpperCase() === g.concept.label
    );
    const landmarkSeparation = clampScore(found?.landmark_separation, 7);
    const artifactCleanliness = clampScore(found?.artifact_cleanliness, 8);
    const zoomReadability = clampScore(found?.zoom_readability, 7);
    const seriesContinuity = clampScore(found?.series_continuity, 8);
    const hasTextArtifacts = Boolean(found?.has_text_artifacts);
    const totalScore =
      landmarkSeparation +
      artifactCleanliness +
      zoomReadability +
      seriesContinuity -
      (hasTextArtifacts ? 12 : 0);

    byLabel.set(g.concept.label, {
      label: g.concept.label,
      hasTextArtifacts,
      totalScore,
      scores: {
        landmarkSeparation,
        artifactCleanliness,
        zoomReadability,
        seriesContinuity,
      },
      verdict:
        found?.verdict?.trim() ||
        (hasTextArtifacts
          ? "Penalized for visible text/lettering artifacts."
          : "Balanced sunlit editorial composition."),
    });
  }

  // Pick best candidate deterministically: highest clean totalScore, honoring model winner_label on ties
  const preferred = String(parsed?.winner_label || "").trim().toUpperCase();
  const ranked = [...generated].sort((a, b) => {
    const sa = byLabel.get(a.concept.label)!;
    const sb = byLabel.get(b.concept.label)!;
    if (sa.hasTextArtifacts !== sb.hasTextArtifacts) {
      return sa.hasTextArtifacts ? 1 : -1;
    }
    if (sb.totalScore !== sa.totalScore) return sb.totalScore - sa.totalScore;
    if (a.concept.label === preferred) return -1;
    if (b.concept.label === preferred) return 1;
    return 0;
  });

  return {
    winnerLabel: ranked[0].concept.label,
    provider,
    byLabel,
  };
}

/**
 * Executes the Official Living Mural Volume Creation Workflow server-side:
 * 1. Pulls unassigned (non-skipped) clippings (or explicit storyIds)
 * 2. Normalizes any missing Arabic copy (up to 5 per run to stay within serverless limits)
 * 3. Generates up to 3 distinct 4:3 ligne-claire mural candidates in parallel
 * 4. Runs multimodal Vision critique to select the cleanest, best-separated winner
 * 5. Uploads only the winner to R2, runs Vision beacon auto-location, and saves a Draft Volume
 */
export async function buildNextVolumeAutomated(
  options: BuildNextVolumeOptions = {}
): Promise<BuildNextVolumeResult> {
  if (process.env.VERCEL === "1" && !getR2Config()) {
    throw new Error(
      "Cloudflare R2 storage is not configured on Vercel; cannot store generated mural."
    );
  }

  const maxStories = Math.max(1, Math.min(16, options.maxStories ?? 12));
  const candidateCount = Math.max(1, Math.min(3, options.candidateCount ?? 3));
  const status: HeroStatus =
    options.status === "published" || options.status === "archived"
      ? options.status
      : "draft";
  const normalizeMissingAr = options.normalizeMissingAr !== false;

  const data = await getAdminClippingsData();
  const featuredMap = buildFeaturedVolumesMap(data.heroes, data.stories);

  let selectedStories: CommitStory[];
  if (options.storyIds && options.storyIds.length > 0) {
    const wanted = new Set(options.storyIds.map((id) => id.trim()));
    selectedStories = data.stories.filter((s) => wanted.has(s.id)).slice(0, maxStories);
  } else {
    selectedStories = data.stories
      .filter((s) => !s.is_skipped && (featuredMap.get(s.id)?.length ?? 0) === 0)
      .slice(0, maxStories);
  }

  if (selectedStories.length === 0) {
    throw new Error(
      "No unassigned (non-skipped) clippings are available for a new volume. Sync new commits or select explicit clippings."
    );
  }

  // Step 2: Normalize any missing EN/AR copy (capped at 5 to preserve serverless budget)
  let normalizedCount = 0;
  if (normalizeMissingAr) {
    const missingAr = selectedStories
      .filter((s) => !s.title_ar?.trim() || !s.explanation_ar?.trim())
      .slice(0, 5);
    const repoCache = new Map<string, RepoContextSummary | null>();
    for (const story of missingAr) {
      try {
        const cacheKey = `${story.repo_name}:${story.is_private ? "1" : "0"}`;
        if (!repoCache.has(cacheKey)) {
          repoCache.set(
            cacheKey,
            await fetchGithubRepoContext(story.repo_name, story.is_private)
          );
        }
        const commitCtx = await fetchCommitContext(
          story.repo_name,
          story.commit_shas,
          story.is_private
        );
        const norm = await normalizeAndTranslateClipping(
          story,
          repoCache.get(cacheKey) ?? null,
          commitCtx
        );
        const saved = await updateCommitStoryContent(story.id, {
          project_name: norm.project_name,
          project_name_ar: norm.project_name_ar,
          project_tagline: norm.project_tagline,
          project_tagline_ar: norm.project_tagline_ar,
          title: norm.title,
          explanation: norm.explanation,
          title_ar: norm.title_ar,
          explanation_ar: norm.explanation_ar,
          highlights: norm.highlights,
          highlights_ar: norm.highlights_ar,
        });
        if (saved) {
          normalizedCount += 1;
          selectedStories = selectedStories.map((s) => (s.id === saved.id ? saved : s));
        }
      } catch (err) {
        console.warn(`Normalization skipped for ${story.id}:`, err);
      }
    }
  }

  // Step 3: Generate 3 distinct compositional candidates in parallel
  const concepts = buildThreeCandidateConcepts(
    selectedStories,
    options.customVibe,
    candidateCount
  );

  const settled = await Promise.allSettled(
    concepts.map((concept) => generateSingleCandidate(concept))
  );

  const generated: GeneratedCandidate[] = [];
  const failureByLabel = new Map<"A" | "B" | "C", string>();

  settled.forEach((result, idx) => {
    const concept = concepts[idx];
    if (result.status === "fulfilled") {
      generated.push(result.value);
    } else {
      failureByLabel.set(
        concept.label,
        result.reason instanceof Error ? result.reason.message : "Generation failed"
      );
    }
  });

  if (generated.length === 0) {
    const details = [...failureByLabel.entries()]
      .map(([k, v]) => `${k}: ${v}`)
      .join(" ; ");
    throw new Error(`All mural candidates failed to generate. ${details}`);
  }

  // Step 4: Visual Critique & Winner Selection
  const critique = await critiqueCandidatesWithVision(generated, selectedStories.length);
  const winnerCandidate =
    generated.find((g) => g.concept.label === critique.winnerLabel) ?? generated[0];

  const candidatesSummary: CandidateCritiqueItem[] = concepts.map((concept) => {
    const score = critique.byLabel.get(concept.label);
    const err = failureByLabel.get(concept.label);
    if (!score) {
      return {
        label: concept.label,
        conceptName: concept.conceptName,
        generated: false,
        isWinner: false,
        hasTextArtifacts: false,
        totalScore: 0,
        scores: {
          landmarkSeparation: 0,
          artifactCleanliness: 0,
          zoomReadability: 0,
          seriesContinuity: 0,
        },
        verdict: "Failed to generate.",
        error: err,
      };
    }
    return {
      ...score,
      conceptName: concept.conceptName,
      generated: true,
      isWinner: concept.label === winnerCandidate.concept.label,
    };
  });

  // Step 5: Upload ONLY the winning mural to R2 & Vision-locate beacons
  const nextVersion = (data.heroes[0]?.version || 0) + 1;
  const volumeLabel = options.volumeLabel?.trim() || `Vol. ${nextVersion}`;

  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const key = `heroes/volume-v${nextVersion}-${stamp}.${winnerCandidate.ext}`;
  const stored = await storeStoryImage(
    key,
    winnerCandidate.bytes,
    winnerCandidate.mimeType
  );

  let beacons: BeaconMap = {};
  let locatorProvider = "skipped";
  let fallbackSkipped = false;

  const located = await locateBeaconsWithVision(
    {
      data: winnerCandidate.bytes.toString("base64"),
      mimeType: winnerCandidate.mimeType,
    },
    selectedStories
  );
  locatorProvider = located.provider;
  if (located.provider === "fallback-spread" && !options.allowFallback) {
    fallbackSkipped = true;
  } else {
    beacons = located.beacons;
  }

  const hero = await createHeroVolumeSnapshot({
    image_url: stored.url,
    volume_label: volumeLabel,
    status,
    world_prompt: winnerCandidate.concept.prompt,
    beacons,
    stories: selectedStories,
  });

  const winnerSummary = candidatesSummary.find((c) => c.isWinner)!;

  return {
    ok: true,
    hero,
    storage: stored.backend,
    imageProvider: winnerCandidate.provider,
    critiqueProvider: critique.provider,
    locatorProvider,
    fallbackSkipped,
    normalizedCount,
    storyCount: selectedStories.length,
    beaconCount: Object.keys(hero.beacons).length,
    winner: {
      label: winnerCandidate.concept.label,
      conceptName: winnerCandidate.concept.conceptName,
      verdict: winnerSummary.verdict,
      totalScore: winnerSummary.totalScore,
    },
    candidates: candidatesSummary,
  };
}
