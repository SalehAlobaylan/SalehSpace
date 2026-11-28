import type { CommitSceneSpec } from "./commitSceneTypes";

export type StoryCategory =
  | "architecture"
  | "feature"
  | "security"
  | "performance"
  | "ui"
  | "infra"
  | "ai";

export type StoryRenderMode = "3d" | "image" | "hybrid";

export interface DiffStats {
  files: number;
  additions: number;
  deletions: number;
  languages?: string[];
}

export interface CommitStory {
  id: string;
  session_key: string;
  repo_name: string;
  is_private: boolean;
  commit_shas: string[];
  commit_url: string | null;
  title: string;
  explanation: string;
  category: StoryCategory;
  significance: number;
  diff_stats: DiffStats;
  image_url: string | null;
  scene_spec: CommitSceneSpec | null;
  render_mode: StoryRenderMode;
  hero_landmark: string | null;
  committed_at: string;
  created_at: string;
}

export interface WorldLandmark {
  zone: string;
  element: string;
  story_title: string;
  category: StoryCategory;
  added_at: string;
}

export interface WorldStateLedger {
  theme: string;
  zones: string[];
  landmarks: WorldLandmark[];
  summary: string;
}

export interface HeroSnapshot {
  id: string;
  version: number;
  frame_type: "keyframe" | "delta";
  image_url: string;
  world_state_ledger: WorldStateLedger;
  story_count: number;
  latest_story_id: string | null;
  created_at: string;
}

export interface StoriesPayload {
  hero: HeroSnapshot | null;
  heroes: HeroSnapshot[];
  stories: CommitStory[];
  totalStories: number;
}

export interface IngestRawCommitInput {
  sha: string;
  repo_full_name: string;
  is_private: boolean;
  branch?: string | null;
  message?: string | null;
  files_changed?: number;
  additions?: number;
  deletions?: number;
  committed_at: string;
  status: "pending" | "bundled" | "skipped";
  story_session_key?: string | null;
}

export interface IngestStoryInput {
  session_key: string;
  repo_name: string;
  is_private: boolean;
  commit_shas: string[];
  commit_url?: string | null;
  title: string;
  explanation: string;
  category: StoryCategory;
  significance: number;
  diff_stats: DiffStats;
  image_url?: string | null;
  visual_prompt: string;
  scene_spec?: CommitSceneSpec | null;
  render_mode?: StoryRenderMode;
  hero_landmark?: string | null;
  committed_at: string;
}

export interface IngestHeroInput {
  version: number;
  frame_type: "keyframe" | "delta";
  image_url: string;
  world_state_ledger: WorldStateLedger;
  story_count: number;
  latest_story_session_key?: string | null;
}

export interface IngestPayload {
  raw_commits?: IngestRawCommitInput[];
  stories?: IngestStoryInput[];
  hero?: IngestHeroInput | null;
  last_synced_at?: string;
}
