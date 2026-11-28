-- Migration 004: Commit Stories & Living Hero Mural
-- Idempotent and standalone: safe to run on any SalehSpace Postgres database.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS commit_stories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_key TEXT NOT NULL UNIQUE,
  repo_name TEXT NOT NULL,
  is_private BOOLEAN NOT NULL DEFAULT FALSE,
  commit_shas TEXT[] NOT NULL,
  commit_url TEXT,
  title TEXT NOT NULL,
  explanation TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'feature',
  significance SMALLINT NOT NULL DEFAULT 3,
  diff_stats JSONB NOT NULL DEFAULT '{}'::jsonb,
  image_url TEXT NOT NULL,
  visual_prompt TEXT NOT NULL,
  hero_landmark TEXT,
  committed_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS raw_commits (
  sha TEXT PRIMARY KEY,
  repo_full_name TEXT NOT NULL,
  is_private BOOLEAN NOT NULL DEFAULT FALSE,
  branch TEXT,
  message TEXT,
  files_changed INTEGER NOT NULL DEFAULT 0,
  additions INTEGER NOT NULL DEFAULT 0,
  deletions INTEGER NOT NULL DEFAULT 0,
  committed_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- pending | bundled | skipped
  story_id UUID REFERENCES commit_stories(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hero_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version INTEGER NOT NULL UNIQUE,
  frame_type TEXT NOT NULL DEFAULT 'keyframe', -- keyframe | delta
  image_url TEXT NOT NULL,
  world_state_ledger JSONB NOT NULL DEFAULT '{}'::jsonb,
  story_count INTEGER NOT NULL DEFAULT 0,
  latest_story_id UUID REFERENCES commit_stories(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS story_sync_state (
  key TEXT PRIMARY KEY,
  last_synced_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_commit_stories_committed_at ON commit_stories (committed_at DESC);
CREATE INDEX IF NOT EXISTS idx_commit_stories_category ON commit_stories (category);
CREATE INDEX IF NOT EXISTS idx_raw_commits_status ON raw_commits (status, committed_at DESC);
CREATE INDEX IF NOT EXISTS idx_raw_commits_story_id ON raw_commits (story_id);
CREATE INDEX IF NOT EXISTS idx_hero_snapshots_version ON hero_snapshots (version DESC);
