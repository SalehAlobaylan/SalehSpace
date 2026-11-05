CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE IF NOT EXISTS posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  author TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS blogs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Privacy-hardened: raw IPs are never stored. ip_hash = HMAC-SHA256(x-forwarded-for-first, SITE_SALT)
CREATE TABLE IF NOT EXISTS visitors (
  id BIGSERIAL PRIMARY KEY,
  ip_hash TEXT NOT NULL UNIQUE,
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
  visit_count INTEGER NOT NULL DEFAULT 1,
  time_on_page_ms BIGINT,
  max_scroll_pct SMALLINT
);

CREATE TABLE IF NOT EXISTS visit_events (
  id BIGSERIAL PRIMARY KEY,
  ip_hash TEXT NOT NULL,
  path TEXT,
  referrer TEXT,
  kind TEXT NOT NULL DEFAULT 'pageview',
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  time_on_page_ms BIGINT,
  max_scroll_pct SMALLINT,
  meta JSONB,
  is_bot BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS login_attempts (
  ip_hash TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  last_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS login_audit_log (
  id BIGSERIAL PRIMARY KEY,
  ip_hash TEXT NOT NULL,
  success BOOLEAN NOT NULL,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS schema_migrations (
  filename TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_updated_at ON posts (updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_blogs_created_at ON blogs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_blogs_updated_at ON blogs (updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_visitors_last_seen_at ON visitors (last_seen_at DESC);
CREATE INDEX IF NOT EXISTS idx_visitors_first_seen_at ON visitors (first_seen_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_visitors_ip_hash_unique ON visitors (ip_hash);
CREATE INDEX IF NOT EXISTS idx_visit_events_ip_hash_created ON visit_events (ip_hash, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visit_events_kind_created ON visit_events (kind, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visit_events_path_created ON visit_events (path, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visit_events_created_at_ret ON visit_events (created_at);
CREATE INDEX IF NOT EXISTS idx_login_audit_ip_hash_created ON login_audit_log (ip_hash, created_at DESC);

DROP TRIGGER IF EXISTS set_posts_updated_at ON posts;
CREATE TRIGGER set_posts_updated_at
BEFORE UPDATE ON posts
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS set_blogs_updated_at ON blogs;
CREATE TRIGGER set_blogs_updated_at
BEFORE UPDATE ON blogs
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();
