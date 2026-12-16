-- Migration 009: Per-clipping skipped flag so low-signal commits can be excluded
-- from future volumes without disabling the entire repository or being re-ingested.

ALTER TABLE commit_stories
  ADD COLUMN IF NOT EXISTS is_skipped BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_commit_stories_is_skipped
  ON commit_stories (is_skipped);
