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
  MuralCandidate,
} from "./commitStoryTypes";
import { getR2Config, storeStoryImage } from "./storyStorage";

const FULL_BLEED_CORE_INVARIANTS = [
  "High-craft, joyful, optimistic visual storytelling with crisp silhouettes and intentional lighting — never generic blurry AI art, never dark or dystopian, and NO floating islands.",
  "Full-bleed 4:3 composition extending 100% edge-to-edge with ZERO white/ivory border, ZERO frame, and ZERO paper margin.",
  "Strictly ZERO text, ZERO letters, ZERO numbers, ZERO compass letters (N/E/S/W), ZERO UI HUD, ZERO labels, ZERO signs, and ZERO watermarks anywhere in the image.",
].join(" ");

interface WorldPattern {
  id: string;
  conceptName: string;
  artStyle: string;
  palette: string;
  setting: string;
  keywords: string[];
}

/**
 * Curated library of genuinely distinct ART STYLES, MEDIUMS, ENERGIES, and WORLDS
 * so consecutive volumes never feel locked to one drawing style (e.g. ligne claire)
 * or one biome (e.g. desert/sandstone).
 */
const VOLUME_WORLD_PATTERNS: WorldPattern[] = [
  {
    id: "anime-sky-atelier",
    conceptName: "Cinematic Anime Sky-Atelier & Coastal Hillside",
    artStyle:
      "Lush cinematic Japanese anime background art (Studio Ghibli / Makoto Shinkai energy) — vibrant cel-shaded architecture, luminous towering cumulus clouds, rich sunlight shafts, and sparkling atmospheric depth.",
    palette:
      "Sparkling cerulean sky, crisp cloud white, lush hillside emerald, warm sunlit cedar timber, glowing golden-hour interior windows, and coral-red tile accents.",
    setting:
      "A vibrant multi-level sunlit anime hillside inventor's town and glass-walled sky-atelier overlooking a sparkling bay, connected by stepped staircases, cable tracks, and open terraces.",
    keywords: ["anime", "ghibli", "cel-shaded", "shinkai", "sky-atelier"],
  },
  {
    id: "stylized-3d-game-diorama",
    conceptName: "Stylized 3D Isometric Indie Game Diorama",
    artStyle:
      "Vibrant stylized 3D isometric indie video game art & miniature architectural diorama (Monument Valley / Two Point Campus / modern Nintendo stylized 3D energy) — tactile smooth clay-and-enamel materials, soft global illumination, crisp ambient occlusion, and playful chunky silhouettes.",
    palette:
      "Vivid electric turquoise, deep cobalt, warm coral, soft cream enamel, glowing amber lights, and fresh mint greenery.",
    setting:
      "A colorful isometric stylized 3D game-world campus built across stepped multi-level platforms, glowing glass walkways, miniature workshops, and playful interactive stations.",
    keywords: ["isometric", "3d", "game", "diorama", "monument valley", "miniature"],
  },
  {
    id: "digital-graphic-novel-cutaway",
    conceptName: "Bold Digital Graphic-Novel Multi-Floor Cutaway",
    artStyle:
      "Bold modern digital illustration & stylized animated-feature concept art (Spider-Verse / Firewatch / sleek painted vector energy) — crisp graphic silhouettes, dramatic stylized lighting, rich color contrast, and zero muddy ink outlines.",
    palette:
      "Deep electric indigo twilight sky, luminous cyan and teal highlights, warm golden-amber interior glow, and punchy coral-orange accents.",
    setting:
      "A sleek, high-energy multi-floor cross-section cutaway of a modern creative engineering headquarters glowing warmly against a vibrant twilight sky, with each project living inside its own sharply framed open-fronted room.",
    keywords: ["digital", "graphic-novel", "spider-verse", "cutaway", "twilight", "vector"],
  },
  {
    id: "hd2d-pixel-art-harbor",
    conceptName: "Crisp HD-2D Indie Pixel-Art Harbor Town",
    artStyle:
      "High-craft modern HD-2D indie game pixel art (Eastward / Octopath Traveler / Stardew architectural craft) — crisp pixel clusters, rich dithered water reflections, warm volumetric glow, and lively miniature charm.",
    palette:
      "Deep teal harbor water, warm lantern gold, mossy roof greens, weathered pine timber, brick-red accents, and crisp sky blue.",
    setting:
      "A bustling multi-tiered pixel-art coastal craft town with wooden piers, cozy glowing workshops, an elevated rail bridge, a hillside lighthouse observatory, and sunlit market terraces.",
    keywords: ["pixel", "hd-2d", "16-bit", "eastward", "sprite"],
  },
  {
    id: "cartoon-animated-feature-campus",
    conceptName: "Playful Animated-Feature Cartoon Invention Campus",
    artStyle:
      "Expressive modern 2D animated-feature background art & stylized cartoon illustration (Cartoon Saloon / Pixar 2D concept art energy) — bold sculptural shapes, lively curved architecture, playful proportions, and vibrant gouache-digital color.",
    palette:
      "Bright sky azure, sunny lemon-gold, fresh grassy green, playful tangerine, crisp chalk white, and deep navy shadows.",
    setting:
      "A joyful, kinetic cartoon invention campus curving around a bright hilltop park with whimsical dome studios, tube slides, rooftop gardens, and bustling open-air workshops.",
    keywords: ["cartoon", "animated-feature", "whimsical", "pixar 2d", "sculptural"],
  },
  {
    id: "midcentury-risograph-atelier",
    conceptName: "Mid-Century Modern Risograph & Screenprint World",
    artStyle:
      "Bold mid-century modern editorial screenprint & risograph illustration (Charley Harper / vintage travel-poster graphic design energy) — crisp geometric forms, layered flat-color print textures, subtle halftone grain, and joyful graphic clarity.",
    palette:
      "Cobalt blue, fluorescent coral, mint teal, warm mustard yellow, forest green, and crisp off-white paper grain.",
    setting:
      "A bold, rhythmically composed mid-century modernist science-and-design pavilion complex with sleek cantilevered decks, geometric domes, stylized bridges, and crisp terraced gardens.",
    keywords: ["risograph", "screenprint", "mid-century", "geometric", "halftone"],
  },
  {
    id: "botanical-ligne-claire-conservatory",
    conceptName: "Botanical Glasshouse & Rain-Washed Conservatory (Ligne Claire)",
    artStyle:
      "Refined adult editorial French ligne claire hand-drawn ink linework with lush watercolor washes (The New Yorker / Monocle editorial craft).",
    palette:
      "Lush emerald and viridian botanical greens, misty sage, luminous glass-and-iron teal, warm brass, ivory skylight highlights, and coral blooms.",
    setting:
      "An expansive iron-and-glass botanical conservatory complex nestled in terraced emerald gardens, with domed glass pavilions, reflecting lotus pools, elevated brass catwalks, and sunlit studio orangeries.",
    keywords: ["botanical", "glasshouse", "conservatory", "ligne claire", "emerald"],
  },
  {
    id: "nordic-painted-fjord-shipyard",
    conceptName: "Painterly Nordic Fjord Harbor & Timber Shipyard",
    artStyle:
      "Rich painterly digital gouache & atmospheric concept painting — visible expressive brushwork, crisp Nordic daylight, reflective fjord water, and tactile timber textures.",
    palette:
      "Crisp fjord slate-blue, deep spruce green, warm birch cream, weathered cedar, oxidized copper-teal roofs, and signal-red harbor accents.",
    setting:
      "A crisp Nordic coastal fjord harbor with stepped timber boathouses, a sunlit shipyard pier, a cliffside lighthouse observatory, red cable ferries, and pine-clad ridges.",
    keywords: ["nordic", "fjord", "shipyard", "painterly", "gouache"],
  },
  {
    id: "solarpunk-alpine-funicular",
    conceptName: "Solarpunk Alpine Railway & Glass Conservatory Ridge",
    artStyle:
      "Luminous contemporary solarpunk digital concept art — crisp architectural rendering with sunlit glass reflections, lush terraced greenery, and vibrant optimistic sci-fi-craft energy.",
    palette:
      "Clear alpine cobalt sky, snow-bright limestone, lush jade hanging gardens, warm cedar, vermilion funicular cars, and gleaming brass.",
    setting:
      "A sweeping alpine mountain valley connected by a sleek red funicular and glass-arched viaducts, featuring a high-ridge observatory dome, lakeside engineering pavilions, and sunlit terraced stations.",
    keywords: ["solarpunk", "alpine", "funicular", "glacier", "viaduct"],
  },
];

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
  imageUrl?: string;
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

function pickDistinctWorldPatterns(
  previousHeroes: HeroSnapshot[],
  needed: number
): WorldPattern[] {
  const priorCorpus = previousHeroes
    .filter((h) => h.status !== "archived")
    .map((h) =>
      [
        h.world_prompt || "",
        h.world_state_ledger?.theme || "",
        h.world_state_ledger?.summary || "",
      ]
        .join(" ")
        .toLowerCase()
    )
    .join(" ");

  // Rotate by existing volume count and prioritize patterns unused in earlier volumes
  const rotationOffset = (previousHeroes.length * 3) % VOLUME_WORLD_PATTERNS.length;
  const rotated = [
    ...VOLUME_WORLD_PATTERNS.slice(rotationOffset),
    ...VOLUME_WORLD_PATTERNS.slice(0, rotationOffset),
  ];

  const unused = rotated.filter(
    (p) => !p.keywords.some((kw) => priorCorpus.includes(kw))
  );
  const used = rotated.filter((p) =>
    p.keywords.some((kw) => priorCorpus.includes(kw))
  );

  return [...unused, ...used].slice(0, needed);
}

function buildThreeCandidateConcepts(
  stories: CommitStory[],
  previousHeroes: HeroSnapshot[],
  customVibe?: string | null,
  count = 3
): CandidateConcept[] {
  const clampedCount = Math.max(1, Math.min(3, count));
  const landmarkList = stories
    .map(
      (s, i) =>
        `${i + 1}. [${s.project_name || s.repo_name}] ${s.title} — ${
          s.hero_landmark || s.explanation.slice(0, 140)
        }`
    )
    .join("\n");

  const labels: Array<"A" | "B" | "C"> = ["A", "B", "C"];
  const pickedPatterns = pickDistinctWorldPatterns(previousHeroes, clampedCount);
  const customText = customVibe?.trim() || "";

  const antiDesertRule = customText
    ? ""
    : "ANTI-REPETITION RULE: Do NOT depict desert dunes, sandstone citadels, Arabian courtyards, palm oases, or terracotta/sand-dominated palettes — earlier volumes already used that look. Commit 100% to this candidate's distinct biome, architecture, and color atmosphere.";

  return labels.slice(0, clampedCount).map((label, idx) => {
    const pattern = pickedPatterns[idx % pickedPatterns.length];
    const useCustom = idx === 0 && Boolean(customText);
    const conceptName = useCustom
      ? `Custom: ${customText.slice(0, 48)}`
      : pattern.conceptName;
    const setting = useCustom
      ? `${customText} — arranged with wide spatial separation across distinct architectural and landscape pockets so every landmark sits in its own readable zone.`
      : pattern.setting;
    const styleLine = useCustom
      ? "Choose a fresh, high-craft art style and visual energy that fits this custom direction naturally (not limited to French ligne claire ink-and-watercolor)."
      : `Art Style & Medium: ${pattern.artStyle}`;
    const paletteLine = useCustom
      ? "Choose a cohesive color palette that fits this custom setting naturally (avoid generic desert/sandstone clichés unless explicitly requested)."
      : `Color Atmosphere: ${pattern.palette}`;

    return {
      label,
      conceptName,
      setting,
      prompt: [
        styleLine,
        FULL_BLEED_CORE_INVARIANTS,
        paletteLine,
        `World Setting & Pattern (${conceptName}): ${setting}`,
        antiDesertRule,
        `Spread these ${stories.length} real engineering creations evenly across distinct, well-separated visual pockets of the 4:3 scene (upper-left, mid-left, lower-left, upper-center, center, upper-right, mid-right, lower-right) so each landmark can be zoomed cleanly at 2.0x without crowding or overlapping:`,
        landmarkList,
        "Keep all artwork strictly text-free (no signs, no map words, no compass letters, no UI HUD, no numbers) and full-bleed to all four edges.",
      ]
        .filter(Boolean)
        .join("\n\n"),
    };
  });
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
You are inspecting ${generated.length} candidate 4:3 murals across distinct art styles and visual energies (provided in order: ${generated
    .map((g) => `Candidate ${g.concept.label}`)
    .join(", ")}) designed to hold ${storyCount} interactive beacons on mobile portrait (~393px) and desktop.

Candidates:
${labelsList}

Score EVERY candidate from 1 to 10 on:
1. landmark_separation: Do distinct landmarks have clean spatial separation so ${storyCount} pins won't overlap on mobile?
2. artifact_cleanliness: Strictly ZERO stray text, fake map lettering, compass letters (N/E/S/W), UI HUD, numbers, or visual distortions. Set has_text_artifacts=true if ANY letters, words, or numbers appear.
3. zoom_readability: Will individual pockets look crisp and framed well at 2.0x–2.2x zoom?
4. series_continuity: High visual craft, bold artistic originality (distinct style/energy rather than repetitive ligne-claire or desert clichés), and clean full-bleed edge-to-edge composition.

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

  // Step 3: Generate 3 genuinely distinct world patterns & palettes in parallel
  const concepts = buildThreeCandidateConcepts(
    selectedStories,
    data.heroes,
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

  // Step 5: Upload ALL generated candidates to R2 so the user can inspect & switch freely in Studio
  const nextVersion = (data.heroes[0]?.version || 0) + 1;
  const volumeLabel = options.volumeLabel?.trim() || `Vol. ${nextVersion}`;
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);

  const uploadedByLabel = new Map<"A" | "B" | "C", { url: string; backend: "r2" | "local" }>();
  await Promise.all(
    generated.map(async (cand) => {
      const key = `heroes/volume-v${nextVersion}-${cand.concept.label.toLowerCase()}-${stamp}.${cand.ext}`;
      const res = await storeStoryImage(key, cand.bytes, cand.mimeType);
      uploadedByLabel.set(cand.concept.label, res);
    })
  );

  const stored = uploadedByLabel.get(winnerCandidate.concept.label)!;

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

  const storedCandidates: MuralCandidate[] = [];
  for (const item of candidatesSummary) {
    const up = uploadedByLabel.get(item.label);
    const gen = generated.find((g) => g.concept.label === item.label);
    if (!up || !gen) continue;
    item.imageUrl = up.url;
    storedCandidates.push({
      id: item.label,
      label: `Candidate ${item.label}`,
      concept_name: item.conceptName,
      image_url: up.url,
      world_prompt: gen.concept.prompt,
      is_recommended: item.isWinner,
      score: item.totalScore,
      verdict: item.verdict,
      beacons: item.isWinner && Object.keys(beacons).length > 0 ? beacons : undefined,
    });
  }

  const hero = await createHeroVolumeSnapshot({
    image_url: stored.url,
    volume_label: volumeLabel,
    status,
    world_prompt: winnerCandidate.concept.prompt,
    beacons,
    stories: selectedStories,
    candidates: storedCandidates,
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
