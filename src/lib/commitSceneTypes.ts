export type VignetteMotif =
  | "paper_plane_fleet"
  | "mini_globe"
  | "parchment_atlas"
  | "compass_rose"
  | "radar_sweep"
  | "salvo_arcs"
  | "feed_cards"
  | "equalizer_bars"
  | "golden_arch"
  | "data_stream"
  | "ai_blossom"
  | "vault_lock"
  | "mobile_charm"
  | "clockwork_gears";

// Legacy archetypes remain valid for backward compatibility with older DB rows
export type LegacyArchetype =
  | "gateway"
  | "compute_hub"
  | "database"
  | "radar_dome"
  | "shield_wall"
  | "ui_panel"
  | "ai_node"
  | "queue_broker";

export type SceneArchetype = VignetteMotif | LegacyArchetype;

export type SceneAccent =
  | "amber"
  | "cream"
  | "teal"
  | "cyan"
  | "emerald"
  | "rose";

export type SceneFlowStyle = "pulse" | "beam" | "orbit";

export interface SceneNode {
  id: string;
  archetype: SceneArchetype;
  label: string;
  role: string;
  accent: SceneAccent;
  scale?: number;
}

export interface SceneFlow {
  from: string;
  to: string;
  label?: string;
  style: SceneFlowStyle;
}

export interface CommitSceneSpec {
  zone: string;
  nodes: SceneNode[];
  flows: SceneFlow[];
}

export const VIGNETTE_MOTIFS = new Set<VignetteMotif>([
  "paper_plane_fleet",
  "mini_globe",
  "parchment_atlas",
  "compass_rose",
  "radar_sweep",
  "salvo_arcs",
  "feed_cards",
  "equalizer_bars",
  "golden_arch",
  "data_stream",
  "ai_blossom",
  "vault_lock",
  "mobile_charm",
  "clockwork_gears",
]);

const VALID_ARCHETYPES = new Set<SceneArchetype>([
  ...VIGNETTE_MOTIFS,
  "gateway",
  "compute_hub",
  "database",
  "radar_dome",
  "shield_wall",
  "ui_panel",
  "ai_node",
  "queue_broker",
]);

const VALID_ACCENTS = new Set<SceneAccent>([
  "amber",
  "cream",
  "teal",
  "cyan",
  "emerald",
  "rose",
]);

const VALID_FLOW_STYLES = new Set<SceneFlowStyle>(["pulse", "beam", "orbit"]);

/**
 * Infers expressive, recognizable miniature vignette motifs from a commit's actual meaning
 * (used as a smart upgrade for legacy planet rows or fallback).
 */
export function inferVignetteMotifs(meta: {
  repoName: string;
  title: string;
  explanation?: string;
  category?: string;
}): VignetteMotif[] {
  const hay = `${meta.repoName} ${meta.title} ${meta.explanation || ""}`.toLowerCase();
  const picked: VignetteMotif[] = [];

  if (/\b(opensky|aircraft|flight|plane|tracking)\b/.test(hay)) {
    picked.push("paper_plane_fleet", "mini_globe");
  }
  if (/\b(tribal|ottoman|archival|migration|atlas|dawha|plates)\b/.test(hay)) {
    picked.push("parchment_atlas", "compass_rose");
  }
  if (/\b(salvo|shrapnel|intercept|defense|threat)\b/.test(hay)) {
    picked.push("salvo_arcs", "radar_sweep");
  }
  if (/\b(sensor|coverage|radar|blind-spot|inventory)\b/.test(hay)) {
    picked.push("radar_sweep", "mini_globe");
  }
  if (/\b(benchmark|monte carlo|rank|score|metric|diagnostic)\b/.test(hay)) {
    picked.push("equalizer_bars");
  }
  if (/\b(feed|card|carousel|social|post|timeline|studio)\b/.test(hay)) {
    picked.push("feed_cards", "equalizer_bars");
  }
  if (/\b(gateway|unify|router|proxy|bridge|api)\b/.test(hay)) {
    picked.push("golden_arch", "data_stream");
  }
  if (/\b(sse|stream|realtime|live|queue|kafka|bullmq|sync)\b/.test(hay)) {
    picked.push("data_stream");
  }
  if (/\b(ai|llm|agent|neural|embed|model|deepseek|openai)\b/.test(hay)) {
    picked.push("ai_blossom");
  }
  if (/\b(auth|security|hmac|pin|credential|token|vault|lock|db|postgres|sql)\b/.test(hay)) {
    picked.push("vault_lock");
  }
  if (/\b(mobile|ios|android|app)\b/.test(hay)) {
    picked.push("mobile_charm");
  }
  if (/\b(map|geo|spatial|canvas)\b/.test(hay) && !picked.includes("parchment_atlas")) {
    picked.push("mini_globe", "compass_rose");
  }
  if (/\b(engine|kernel|compute|hub|worker|sim)\b/.test(hay)) {
    picked.push("clockwork_gears");
  }

  const unique = [...new Set(picked)];
  if (unique.length >= 2) return unique.slice(0, 3);
  if (unique.length === 1) {
    return [unique[0], unique[0] === "clockwork_gears" ? "data_stream" : "clockwork_gears"];
  }

  return ["clockwork_gears", "data_stream"];
}

export function buildFallbackSceneSpec(meta: {
  repoName: string;
  title: string;
  explanation?: string;
  category?: string;
}): CommitSceneSpec {
  const motifs = inferVignetteMotifs(meta);
  const accents: SceneAccent[] = ["amber", "cyan", "cream"];
  const nodes: SceneNode[] = motifs.map((motif, i) => ({
    id: `m_${i}`,
    archetype: motif,
    label: motif.replace(/_/g, " "),
    role: meta.title.slice(0, 60),
    accent: accents[i % accents.length],
    scale: i === 0 ? 1.15 : 0.95,
  }));
  const flows: SceneFlow[] =
    nodes.length >= 2
      ? [{ from: nodes[0].id, to: nodes[1].id, style: "pulse" }]
      : [];

  return {
    zone: meta.repoName || "Craft",
    nodes,
    flows,
  };
}

export function sanitizeSceneSpec(
  raw: unknown,
  fallbackMeta: { repoName: string; title: string; explanation?: string; category?: string }
): CommitSceneSpec {
  if (!raw || typeof raw !== "object") {
    return buildFallbackSceneSpec(fallbackMeta);
  }

  const obj = raw as Record<string, unknown>;
  const zone =
    typeof obj.zone === "string" && obj.zone.trim()
      ? obj.zone.trim().slice(0, 40)
      : fallbackMeta.repoName || "Craft";

  const rawNodes = Array.isArray(obj.nodes) ? obj.nodes : [];
  const seenIds = new Set<string>();
  const nodes: SceneNode[] = [];

  for (const item of rawNodes.slice(0, 5)) {
    if (!item || typeof item !== "object") continue;
    const n = item as Record<string, unknown>;
    const rawId =
      typeof n.id === "string" && n.id.trim()
        ? n.id.trim().replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 24)
        : `node_${nodes.length + 1}`;
    const id = seenIds.has(rawId) ? `${rawId}_${nodes.length + 1}` : rawId;
    seenIds.add(id);

    const archetype = VALID_ARCHETYPES.has(n.archetype as SceneArchetype)
      ? (n.archetype as SceneArchetype)
      : "clockwork_gears";
    const accent = VALID_ACCENTS.has(n.accent as SceneAccent)
      ? (n.accent as SceneAccent)
      : nodes.length === 0
        ? "amber"
        : "cyan";
    const label =
      typeof n.label === "string" && n.label.trim()
        ? n.label.trim().slice(0, 28)
        : archetype.replace(/_/g, " ");
    const role =
      typeof n.role === "string" && n.role.trim()
        ? n.role.trim().slice(0, 80)
        : "";
    const scaleRaw = typeof n.scale === "number" && Number.isFinite(n.scale) ? n.scale : 1;
    const scale = Math.max(0.75, Math.min(1.35, scaleRaw));

    nodes.push({ id, archetype, label, role, accent, scale });
  }

  if (nodes.length === 0) {
    return buildFallbackSceneSpec(fallbackMeta);
  }

  // If all nodes are legacy abstract planet types, upgrade them to expressive vignette motifs
  const hasAnyRichMotif = nodes.some((n) => VIGNETTE_MOTIFS.has(n.archetype as VignetteMotif));
  if (!hasAnyRichMotif) {
    return buildFallbackSceneSpec(fallbackMeta);
  }

  const rawFlows = Array.isArray(obj.flows) ? obj.flows : [];
  const flows: SceneFlow[] = [];
  for (const item of rawFlows.slice(0, 6)) {
    if (!item || typeof item !== "object") continue;
    const f = item as Record<string, unknown>;
    const from = typeof f.from === "string" ? f.from.trim() : "";
    const to = typeof f.to === "string" ? f.to.trim() : "";
    if (!from || !to || from === to || !seenIds.has(from) || !seenIds.has(to)) continue;
    const style = VALID_FLOW_STYLES.has(f.style as SceneFlowStyle)
      ? (f.style as SceneFlowStyle)
      : "pulse";
    const label =
      typeof f.label === "string" && f.label.trim()
        ? f.label.trim().slice(0, 24)
        : undefined;
    flows.push({ from, to, label, style });
  }

  return { zone, nodes, flows };
}
