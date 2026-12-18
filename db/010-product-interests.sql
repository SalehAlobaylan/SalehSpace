-- Migration 010: Product interest signals linked to visitor analytics & admin stats
-- Idempotent: safe to re-run.

CREATE TABLE IF NOT EXISTS product_interests (
  id BIGSERIAL PRIMARY KEY,
  product_id TEXT NOT NULL CHECK (product_id IN ('wahb', 'silah', 'emad', 'dawha')),
  intent TEXT NOT NULL CHECK (intent IN ('try', 'demo', 'partner', 'follow')),
  ip_hash TEXT NOT NULL,
  locale TEXT NOT NULL DEFAULT 'ar',
  contact TEXT,
  note TEXT,
  country TEXT,
  device TEXT,
  is_bot BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (product_id, ip_hash)
);

CREATE INDEX IF NOT EXISTS idx_product_interests_product_created
  ON product_interests (product_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_product_interests_created
  ON product_interests (created_at DESC);
