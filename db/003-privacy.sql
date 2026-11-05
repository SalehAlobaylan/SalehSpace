-- Migration 003: privacy hardening — hash legacy IPs at rest, richer event telemetry
-- Requires SITE_SALT passed as `app.site_salt` (scripts/migrate.mjs sets it).
-- Idempotent: safe to re-run; detects whether the legacy `ip_address` column exists.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
BEGIN
  IF current_setting('app.site_salt', true) IS NULL OR current_setting('app.site_salt', true) = '' THEN
    RAISE EXCEPTION 'app.site_salt is not set — run through scripts/migrate.mjs with SITE_SALT configured';
  END IF;
END $$;

-- ---------- visitors ----------
ALTER TABLE visitors ADD COLUMN IF NOT EXISTS ip_hash TEXT;
ALTER TABLE visitors ADD COLUMN IF NOT EXISTS time_on_page_ms BIGINT;
ALTER TABLE visitors ADD COLUMN IF NOT EXISTS max_scroll_pct SMALLINT;

DO $$
DECLARE has_ip boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'visitors' AND column_name = 'ip_address'
  ) INTO has_ip;

  IF has_ip THEN
    UPDATE visitors
       SET ip_hash = encode(hmac(host(ip_address), current_setting('app.site_salt', true), 'sha256'), 'hex')
     WHERE ip_hash IS NULL;
    DELETE FROM visitors WHERE ip_hash IS NULL;
    ALTER TABLE visitors DROP COLUMN ip_address;
  END IF;
END $$;

ALTER TABLE visitors ALTER COLUMN ip_hash SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_visitors_ip_hash_unique ON visitors (ip_hash);

-- ---------- visit_events ----------
ALTER TABLE visit_events ADD COLUMN IF NOT EXISTS ip_hash TEXT;
ALTER TABLE visit_events ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'pageview';
ALTER TABLE visit_events ADD COLUMN IF NOT EXISTS utm_source TEXT;
ALTER TABLE visit_events ADD COLUMN IF NOT EXISTS utm_medium TEXT;
ALTER TABLE visit_events ADD COLUMN IF NOT EXISTS utm_campaign TEXT;
ALTER TABLE visit_events ADD COLUMN IF NOT EXISTS time_on_page_ms BIGINT;
ALTER TABLE visit_events ADD COLUMN IF NOT EXISTS max_scroll_pct SMALLINT;
ALTER TABLE visit_events ADD COLUMN IF NOT EXISTS meta JSONB;

DO $$
DECLARE has_ip boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'visit_events' AND column_name = 'ip_address'
  ) INTO has_ip;

  IF has_ip THEN
    UPDATE visit_events
       SET ip_hash = encode(hmac(host(ip_address), current_setting('app.site_salt', true), 'sha256'), 'hex')
     WHERE ip_hash IS NULL;
    DELETE FROM visit_events WHERE ip_hash IS NULL;
    ALTER TABLE visit_events DROP COLUMN ip_address;
  END IF;
END $$;

ALTER TABLE visit_events ALTER COLUMN ip_hash SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_visit_events_ip_hash_created ON visit_events (ip_hash, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visit_events_kind_created ON visit_events (kind, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visit_events_path_created ON visit_events (path, created_at DESC);

-- ---------- login_attempts ----------
ALTER TABLE login_attempts ADD COLUMN IF NOT EXISTS ip_hash TEXT;

DO $$
DECLARE has_ip boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'login_attempts' AND column_name = 'ip_address'
  ) INTO has_ip;

  IF has_ip THEN
    UPDATE login_attempts
       SET ip_hash = encode(hmac(host(ip_address), current_setting('app.site_salt', true), 'sha256'), 'hex')
     WHERE ip_hash IS NULL;
    DELETE FROM login_attempts WHERE ip_hash IS NULL;
    ALTER TABLE login_attempts DROP CONSTRAINT IF EXISTS login_attempts_pkey;
    ALTER TABLE login_attempts DROP COLUMN ip_address;
    ALTER TABLE login_attempts ADD PRIMARY KEY (ip_hash);
  END IF;
END $$;

ALTER TABLE login_attempts ALTER COLUMN ip_hash SET NOT NULL;

-- ---------- login_audit_log ----------
ALTER TABLE login_audit_log ADD COLUMN IF NOT EXISTS ip_hash TEXT;

DO $$
DECLARE has_ip boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'login_audit_log' AND column_name = 'ip_address'
  ) INTO has_ip;

  IF has_ip THEN
    UPDATE login_audit_log
       SET ip_hash = encode(hmac(host(ip_address), current_setting('app.site_salt', true), 'sha256'), 'hex')
     WHERE ip_hash IS NULL;
    DELETE FROM login_audit_log WHERE ip_hash IS NULL;
    ALTER TABLE login_audit_log DROP COLUMN ip_address;
  END IF;
END $$;

ALTER TABLE login_audit_log ALTER COLUMN ip_hash SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_login_audit_ip_hash_created ON login_audit_log (ip_hash, created_at DESC);

-- ---------- retention helper ----------
CREATE INDEX IF NOT EXISTS idx_visit_events_created_at_ret ON visit_events (created_at);
