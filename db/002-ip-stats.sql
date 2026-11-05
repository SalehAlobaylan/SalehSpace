-- Migration 002: telemetry baseline — create/upgrade the stats tables.
-- Idempotent: safe to re-run, and safe on databases already bootstrapped from schema.sql.
-- NOTE: expects to run BEFORE 003-privacy.sql (raw IPs still in place at this stage).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Fresh database without the tables → create the legacy (raw-IP) baseline.
-- Existing databases → statement is a no-op, columns are backfilled below.
CREATE TABLE IF NOT EXISTS visitors (
  id BIGSERIAL PRIMARY KEY,
  ip_address INET NOT NULL UNIQUE,
  user_agent TEXT,
  country TEXT,
  region TEXT,
  city TEXT,
  device TEXT,
  os TEXT,
  is_bot BOOLEAN NOT NULL DEFAULT FALSE,
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  visited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  visit_count INTEGER NOT NULL DEFAULT 1
);

-- Old TEXT ip → INET (legacy databases)
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'visitors' AND column_name = 'ip_address' AND data_type = 'text'
  ) THEN
    ALTER TABLE visitors ALTER COLUMN ip_address TYPE inet USING ip_address::inet;
  END IF;
END $$;

ALTER TABLE visitors
  ADD COLUMN IF NOT EXISTS region TEXT,
  ADD COLUMN IF NOT EXISTS city TEXT,
  ADD COLUMN IF NOT EXISTS device TEXT,
  ADD COLUMN IF NOT EXISTS os TEXT,
  ADD COLUMN IF NOT EXISTS is_bot BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS visit_count INTEGER NOT NULL DEFAULT 1;

UPDATE visitors SET first_seen_at = COALESCE(first_seen_at, visited_at, NOW()) WHERE first_seen_at IS NULL;
UPDATE visitors SET last_seen_at = COALESCE(last_seen_at, visited_at, NOW()) WHERE last_seen_at IS NULL;

CREATE TABLE IF NOT EXISTS visit_events (
  id BIGSERIAL PRIMARY KEY,
  ip_address INET NOT NULL,
  path TEXT,
  referrer TEXT,
  is_bot BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS login_attempts (
  ip_address INET PRIMARY KEY,
  attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  last_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS login_audit_log (
  id BIGSERIAL PRIMARY KEY,
  ip_address INET NOT NULL,
  success BOOLEAN NOT NULL,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_visitors_last_seen_at ON visitors (last_seen_at DESC);
CREATE INDEX IF NOT EXISTS idx_visitors_first_seen_at ON visitors (first_seen_at DESC);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'visit_events' AND column_name = 'ip_address'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_visit_events_ip_created ON visit_events (ip_address, created_at DESC);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_visit_events_created_at ON visit_events (created_at DESC);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'login_audit_log' AND column_name = 'ip_address'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_login_audit_ip_created ON login_audit_log (ip_address, created_at DESC);
  END IF;
END $$;
