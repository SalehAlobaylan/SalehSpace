-- Add Arabic bilingual fields, normalized project identity, taglines, and highlights to commit_stories
ALTER TABLE commit_stories
  ADD COLUMN IF NOT EXISTS title_ar TEXT,
  ADD COLUMN IF NOT EXISTS explanation_ar TEXT,
  ADD COLUMN IF NOT EXISTS project_name TEXT,
  ADD COLUMN IF NOT EXISTS project_name_ar TEXT,
  ADD COLUMN IF NOT EXISTS project_tagline TEXT,
  ADD COLUMN IF NOT EXISTS project_tagline_ar TEXT,
  ADD COLUMN IF NOT EXISTS highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS highlights_ar JSONB NOT NULL DEFAULT '[]'::jsonb;
