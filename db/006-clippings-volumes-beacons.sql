-- Migration 006: Clippings Volumes, Persisted Beacons & Draft Publishing
-- Idempotent and safe to run on any SalehSpace Postgres database.

ALTER TABLE hero_snapshots
  ADD COLUMN IF NOT EXISTS beacons JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS volume_label TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'published',
  ADD COLUMN IF NOT EXISTS world_prompt TEXT;

ALTER TABLE commit_stories
  ADD COLUMN IF NOT EXISTS volume_id UUID REFERENCES hero_snapshots(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_hero_snapshots_status_version
  ON hero_snapshots (status, version DESC);

CREATE INDEX IF NOT EXISTS idx_commit_stories_volume_id
  ON commit_stories (volume_id, committed_at DESC);
