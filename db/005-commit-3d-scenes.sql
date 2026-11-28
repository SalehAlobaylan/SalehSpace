-- Migration 005: Three.js Commit Universe Scene Specs (Additive & Non-Destructive)
-- Preserves all existing image_url and hero_snapshots data for rollback or hybrid mode.

ALTER TABLE commit_stories
  ALTER COLUMN image_url DROP NOT NULL;

ALTER TABLE commit_stories
  ADD COLUMN IF NOT EXISTS scene_spec JSONB;

ALTER TABLE commit_stories
  ADD COLUMN IF NOT EXISTS render_mode TEXT NOT NULL DEFAULT '3d';

CREATE INDEX IF NOT EXISTS idx_commit_stories_render_mode ON commit_stories (render_mode);
