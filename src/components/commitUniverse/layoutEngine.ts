import {
  buildFallbackSceneSpec,
  sanitizeSceneSpec,
  type CommitSceneSpec,
  type SceneFlow,
  type SceneNode,
} from "@/lib/commitSceneTypes";
import type { CommitStory } from "@/lib/commitStoryTypes";

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface LayoutVignette {
  storyId: string;
  storyIndex: number;
  repoName: string;
  title: string;
  center: Vec3;
}

export interface LayoutNode {
  key: string;
  storyId: string;
  storyIndex: number;
  repoName: string;
  node: SceneNode;
  universePos: Vec3;
  focusPos: Vec3;
  isHeroInOverview: boolean;
}

export interface LayoutFlow {
  key: string;
  storyId: string;
  storyIndex: number;
  fromKey: string;
  toKey: string;
  flow: SceneFlow;
}

export interface TimelineArc {
  fromStoryId: string;
  toStoryId: string;
  storyIndex: number;
  from: Vec3;
  to: Vec3;
}

export interface UniverseLayout {
  chronologicalStories: CommitStory[];
  vignettes: LayoutVignette[];
  nodes: LayoutNode[];
  flows: LayoutFlow[];
  timelineArcs: TimelineArc[];
}

export function resolveStorySceneSpec(story: CommitStory): CommitSceneSpec {
  if (story.scene_spec) {
    return sanitizeSceneSpec(story.scene_spec, {
      repoName: story.repo_name,
      title: story.title,
      explanation: story.explanation,
      category: story.category,
    });
  }
  return buildFallbackSceneSpec({
    repoName: story.repo_name,
    title: story.title,
    explanation: story.explanation,
    category: story.category,
  });
}

/**
 * Floating Miniature Gallery Layout:
 * - Overview Mode: Displays each commit's signature hero miniature floating in a serene 3D arc
 *   connected by silky golden-turquoise ribbons (so visitors immediately see paper planes,
 *   parchment atlas, shuffling feed cards, sweeping radar, golden gateway arch — zero clutter).
 * - Focus Mode: Brings that commit's 2–3 expressive motifs front-and-center as a cohesive sculpture.
 */
export function buildUniverseLayout(stories: CommitStory[]): UniverseLayout {
  const chronologicalStories = [...stories].sort(
    (a, b) => new Date(a.committed_at).getTime() - new Date(b.committed_at).getTime()
  );

  const vignettes: LayoutVignette[] = [];
  const nodes: LayoutNode[] = [];
  const flows: LayoutFlow[] = [];
  const total = chronologicalStories.length;

  chronologicalStories.forEach((story, index) => {
    const spec = resolveStorySceneSpec(story);

    // Graceful 2-row floating gallery arc in Overview so every miniature is unmistakably visible
    const cols = Math.min(4, Math.max(1, Math.ceil(total / 2)));
    const row = Math.floor(index / cols);
    const col = index % cols;
    const itemsInRow = Math.min(cols, total - row * cols);
    const xSpacing = 2.75;
    const zSpacing = 2.4;

    const vx = (col - (itemsInRow - 1) / 2) * xSpacing;
    const vz = (row - (Math.ceil(total / cols) - 1) / 2) * zSpacing;
    const vy = Math.sin(index * 1.45) * 0.42 + (row === 0 ? 0.25 : -0.15);
    const center: Vec3 = { x: vx, y: vy, z: vz };

    vignettes.push({
      storyId: story.id,
      storyIndex: index,
      repoName: story.repo_name,
      title: story.title,
      center,
    });

    const nCount = Math.min(3, spec.nodes.length);
    const activeNodes = spec.nodes.slice(0, nCount);

    activeNodes.forEach((node, localIdx) => {
      // Focus mode: sculptural triangular/paired diorama centered at origin
      let fx = 0;
      let fy = 0;
      let fz = 0;
      if (nCount === 2) {
        fx = localIdx === 0 ? -1.15 : 1.15;
        fy = localIdx === 0 ? 0.15 : -0.05;
        fz = localIdx === 0 ? 0.2 : -0.2;
      } else if (nCount >= 3) {
        const ang = (localIdx / nCount) * Math.PI * 2 - Math.PI / 6;
        fx = Math.cos(ang) * 1.55;
        fz = Math.sin(ang) * 1.3;
        fy = localIdx === 0 ? 0.25 : -0.05;
      }

      nodes.push({
        key: `${story.id}:${node.id}`,
        storyId: story.id,
        storyIndex: index,
        repoName: story.repo_name,
        node,
        universePos: { x: center.x, y: center.y, z: center.z },
        focusPos: { x: fx, y: fy, z: fz },
        isHeroInOverview: localIdx === 0,
      });
    });

    spec.flows.forEach((flow, fIdx) => {
      flows.push({
        key: `${story.id}:flow:${fIdx}`,
        storyId: story.id,
        storyIndex: index,
        fromKey: `${story.id}:${flow.from}`,
        toKey: `${story.id}:${flow.to}`,
        flow,
      });
    });
  });

  // Gentle chronological ribbon linking the floating vignettes
  const timelineArcs: TimelineArc[] = [];
  for (let i = 1; i < vignettes.length; i++) {
    timelineArcs.push({
      fromStoryId: vignettes[i - 1].storyId,
      toStoryId: vignettes[i].storyId,
      storyIndex: i,
      from: vignettes[i - 1].center,
      to: vignettes[i].center,
    });
  }

  return {
    chronologicalStories,
    vignettes,
    nodes,
    flows,
    timelineArcs,
  };
}
