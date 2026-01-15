-- SQL schema mapping canonical models to Postgres tables

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Templates: store canonical template JSON (sections/icons) as jsonb for flexibility
CREATE TABLE IF NOT EXISTS templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL,
  canvas JSONB NOT NULL,
  style JSONB,
  sections JSONB NOT NULL,
  icons JSONB,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

-- Recipes: semantic content
CREATE TABLE IF NOT EXISTS recipes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  subtitle TEXT,
  meta JSONB,
  ingredients JSONB NOT NULL,
  directions JSONB NOT NULL,
  nutrition JSONB,
  notes TEXT,
  source TEXT,
  tags TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

-- Pages: visual instances which reference templates and optional recipes
CREATE TABLE IF NOT EXISTS pages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type TEXT NOT NULL,
  template_id UUID REFERENCES templates(id) ON DELETE RESTRICT,
  recipe_id UUID REFERENCES recipes(id) ON DELETE SET NULL,
  elements JSONB NOT NULL,
  page_order INT NOT NULL DEFAULT 0,
  chapter_id UUID,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

-- Chapters
CREATE TABLE IF NOT EXISTS chapters (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  chapter_order INT NOT NULL DEFAULT 0,
  page_ids JSONB NOT NULL,
  starts_on_right BOOLEAN DEFAULT TRUE,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Assets (images, fonts)
CREATE TABLE IF NOT EXISTS assets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key TEXT,
  url TEXT,
  mime_type TEXT,
  width INT,
  height INT,
  dpi INT,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
