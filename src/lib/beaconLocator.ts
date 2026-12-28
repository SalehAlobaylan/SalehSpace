import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";
import type { BeaconMap, CommitStory } from "./commitStoryTypes";

const LIGNE_CLAIRE_STYLE_PREFIX = [
  "High-craft, joyful, optimistic visual storytelling with crisp silhouettes and intentional lighting — never generic blurry AI art, never dark or dystopian, and NO floating islands.",
  "Give this volume its own fresh ART STYLE / MEDIUM and world pattern — do NOT limit every volume to French ligne claire ink-and-watercolor or desert/sandstone palettes. Feel free to explore cinematic anime, stylized 3D isometric indie game diorama, bold digital graphic-novel cutaway, HD-2D pixel art, animated-feature cartoon, mid-century risograph, or painterly concept art.",
  "Full-bleed 4:3 composition filling the full page edge-to-edge with ZERO border or paper margin.",
  "Strictly ZERO text, ZERO letters, ZERO numbers, ZERO labels, and ZERO watermarks.",
].join(" ");

/**
 * Builds a copy-ready Creative Director prompt for a Volume of clippings,
 * allowing an optional freeform theme/vibe override so every Volume has its own distinct visual world.
 */
export function buildVolumeCreativePrompt(
  stories: CommitStory[],
  customVibe?: string | null
): string {
  const vibeLine = customVibe?.trim()
    ? `World Setting & Vibe: ${customVibe.trim()}`
    : "World Setting & Vibe: Choose a fresh, distinctive architectural or natural setting (such as a botanical glasshouse, Nordic fjord harbor, alpine mountain railway, architectural cross-section atelier, or twilight lantern pier) that has NOT been used in earlier volumes.";

  const landmarks = stories
    .slice(0, 8)
    .map(
      (s, i) =>
        `${i + 1}. [${s.repo_name}] ${s.title} — ${s.hero_landmark || s.explanation}`
    )
    .join("\n");

  return `${LIGNE_CLAIRE_STYLE_PREFIX}\n\n${vibeLine}\n\nWeave these real engineering creations naturally and playfully across distinct areas of the 4:3 scene so each one has breathing room:\n${landmarks}`;
}

async function loadImageAsBase64(imageUrl: string): Promise<{ data: string; mimeType: string }> {
  let buf: Buffer;
  let mimeType = "image/png";

  if (/^https?:\/\//i.test(imageUrl)) {
    const res = await fetch(imageUrl);
    if (!res.ok) throw new Error(`Failed to fetch mural image (${res.status})`);
    const ct = res.headers.get("content-type");
    if (ct && ct.startsWith("image/")) mimeType = ct.split(";")[0];
    buf = Buffer.from(await res.arrayBuffer());
  } else {
    const cleanRel = imageUrl.replace(/^\/+/, "");
    const absPath = path.join(process.cwd(), "public", cleanRel);
    buf = await readFile(absPath);
    if (/\.jpe?g$/i.test(cleanRel)) mimeType = "image/jpeg";
    else if (/\.webp$/i.test(cleanRel)) mimeType = "image/webp";
  }

  // Detect JPEG magic bytes even if saved with .png extension
  if (buf[0] === 0xff && buf[1] === 0xd8) mimeType = "image/jpeg";
  else if (buf[0] === 0x89 && buf[1] === 0x50) mimeType = "image/png";

  return { data: buf.toString("base64"), mimeType };
}

/**
 * Deterministic cleanup pass:
 * 1) Clamp beacons safely inside [0.08, 0.92] so pins never clip at frame edges.
 * 2) Apply minimum-distance repulsion so no two beacons stack on top of each other.
 */
export function resolveBeaconCollisions(beacons: BeaconMap, minDist = 0.085): BeaconMap {
  const entries = Object.entries(beacons).map(([id, b]) => ({
    id,
    x: Math.max(0.08, Math.min(0.92, b.x)),
    y: Math.max(0.08, Math.min(0.92, b.y)),
    zoom: Math.max(1.5, Math.min(2.6, b.zoom)),
    source: b.source,
  }));

  for (let pass = 0; pass < 10; pass++) {
    for (let i = 0; i < entries.length; i++) {
      for (let j = i + 1; j < entries.length; j++) {
        const a = entries[i];
        const b = entries[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.hypot(dx, dy);
        if (dist < minDist) {
          if (dist < 0.0001) {
            dx = 0.01;
            dy = 0.005;
            dist = Math.hypot(dx, dy);
          }
          const push = (minDist - dist) * 0.52;
          const ux = dx / dist;
          const uy = dy / dist;
          a.x = Math.max(0.08, Math.min(0.92, a.x - ux * push));
          a.y = Math.max(0.08, Math.min(0.92, a.y - uy * push));
          b.x = Math.max(0.08, Math.min(0.92, b.x + ux * push));
          b.y = Math.max(0.08, Math.min(0.92, b.y + uy * push));
        }
      }
    }
  }

  const out: BeaconMap = {};
  for (const e of entries) {
    out[e.id] = {
      x: Number(e.x.toFixed(4)),
      y: Number(e.y.toFixed(4)),
      zoom: Number(e.zoom.toFixed(2)),
      source: e.source,
    };
  }
  return out;
}

interface VisionBoxItem {
  id: string;
  box_2d?: [number, number, number, number];
  x?: number;
  y?: number;
}

function boxesToBeacons(items: VisionBoxItem[], validIds: Set<string>): BeaconMap {
  const out: BeaconMap = {};
  for (const item of items) {
    if (!item?.id || !validIds.has(item.id)) continue;
    if (Array.isArray(item.box_2d) && item.box_2d.length === 4) {
      const [ymin, xmin, ymax, xmax] = item.box_2d.map(Number);
      if ([ymin, xmin, ymax, xmax].every(Number.isFinite)) {
        const x = (xmin + xmax) / 2000;
        const y = (ymin + ymax) / 2000;
        const boxW = Math.max(0.06, Math.abs(xmax - xmin) / 1000);
        const boxH = Math.max(0.06, Math.abs(ymax - ymin) / 1000);
        const span = Math.max(boxW, boxH);
        const zoom = Math.max(1.75, Math.min(2.35, 0.48 / span));
        out[item.id] = { x, y, zoom, source: "vision" };
        continue;
      }
    }
    if (Number.isFinite(Number(item.x)) && Number.isFinite(Number(item.y))) {
      out[item.id] = {
        x: Number(item.x),
        y: Number(item.y),
        zoom: 2.0,
        source: "vision",
      };
    }
  }
  return resolveBeaconCollisions(out);
}

/**
 * Uses Gemini Flash Vision (with OpenAI GPT-4o-mini Vision fallback)
 * to detect exact bounding boxes for every clipping's landmark in a panoramic mural.
 */
export async function locateBeaconsWithVision(
  imageSource: string | { data: string; mimeType: string },
  stories: Pick<CommitStory, "id" | "repo_name" | "title" | "explanation" | "hero_landmark">[]
): Promise<{ beacons: BeaconMap; provider: string }> {
  if (stories.length === 0) return { beacons: {}, provider: "none" };

  const img =
    typeof imageSource === "string" ? await loadImageAsBase64(imageSource) : imageSource;

  const validIds = new Set(stories.map((s) => s.id));
  const listText = stories
    .map(
      (s) =>
        `- id: "${s.id}" | repo: "${s.repo_name}" | title: "${s.title}" | landmark: "${
          s.hero_landmark || s.explanation.slice(0, 110)
        }"`
    )
    .join("\n");

  const prompt = `You are a precision visual locator for an interactive panoramic editorial illustration.
For each engineering clipping listed below, find the single most representative visual landmark/region in this 16:9 illustration and return its bounding box on a 0..1000 normalized scale as [ymin, xmin, ymax, xmax].
Distribute landmarks cleanly across their real visual homes in the drawing (avoid placing two different items on the exact same spot).

Clippings:
${listText}

Return STRICT JSON ONLY with this shape:
{
  "beacons": [
    { "id": "exact_story_id", "box_2d": [ymin, xmin, ymax, xmax] }
  ]
}`;

  // 1) Try Gemini 2.5 Flash Vision (native 0..1000 box_2d training)
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    try {
      const model = process.env.GEMINI_VISION_MODEL?.trim() || "gemini-2.5-flash";
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { inlineData: { mimeType: img.mimeType, data: img.data } },
                  { text: prompt },
                ],
              },
            ],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.1,
            },
          }),
        }
      );

      if (res.ok) {
        const payload = await res.json();
        const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          const parsed = JSON.parse(text) as { beacons?: VisionBoxItem[] };
          const beacons = boxesToBeacons(parsed.beacons || [], validIds);
          if (Object.keys(beacons).length > 0) {
            return { beacons, provider: `gemini:${model}` };
          }
        }
      }
    } catch (err) {
      console.warn("Gemini Vision beacon lookup failed, trying OpenAI fallback:", err);
    }
  }

  // 2) Fallback: OpenAI GPT-4o-mini Vision
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey) {
    const base =
      process.env.OPENAI_BASE_URL?.replace(/\/+$/, "") || "https://api.openai.com/v1";
    const model = process.env.OPENAI_VISION_MODEL?.trim() || "gpt-4o-mini";
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({
        model,
        response_format: { type: "json_object" },
        temperature: 0.1,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              {
                type: "image_url",
                image_url: { url: `data:${img.mimeType};base64,${img.data}` },
              },
            ],
          },
        ],
      }),
    });

    if (res.ok) {
      const payload = await res.json();
      const text = payload?.choices?.[0]?.message?.content;
      if (text) {
        const parsed = JSON.parse(text) as { beacons?: VisionBoxItem[] };
        const beacons = boxesToBeacons(parsed.beacons || [], validIds);
        if (Object.keys(beacons).length > 0) {
          return { beacons, provider: `openai:${model}` };
        }
      }
    }
  }

  // 3) Graceful deterministic spread if both vision providers are unavailable/out of credits
  const fallback: BeaconMap = {};
  stories.forEach((s, idx) => {
    const u = stories.length <= 1 ? 0.5 : (idx + 0.5) / stories.length;
    fallback[s.id] = {
      x: 0.14 + u * 0.72,
      y: 0.45 + Math.sin(idx * 1.4) * 0.18,
      zoom: 1.95,
      source: "vision",
    };
  });
  return { beacons: resolveBeaconCollisions(fallback), provider: "fallback-spread" };
}
