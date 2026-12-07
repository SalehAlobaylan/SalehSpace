-- Migration 008: Clippings Repo Fetch Policy (Include/Exclude, Global Filters & Pattern Rules)
-- Idempotent and safe to run on any SalehSpace Postgres database.

CREATE TABLE IF NOT EXISTS clippings_repo_policy (
  key TEXT PRIMARY KEY,
  mode TEXT NOT NULL DEFAULT 'exclude_selected', -- exclude_selected | include_only
  included_repos TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  excluded_repos TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  include_private BOOLEAN NOT NULL DEFAULT FALSE,
  include_forks BOOLEAN NOT NULL DEFAULT FALSE,
  include_archived BOOLEAN NOT NULL DEFAULT FALSE,
  pattern_rules JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
