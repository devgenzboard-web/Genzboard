-- GENZBOARD DATABASE SCHEMA v2
-- Cloudflare D1 (SQLite)

DROP TABLE IF EXISTS sync_log;
DROP TABLE IF EXISTS sketches;
DROP TABLE IF EXISTS panel_assets;
DROP TABLE IF EXISTS panel_characters;
DROP TABLE IF EXISTS panels;
DROP TABLE IF EXISTS scenes;
DROP TABLE IF EXISTS world_assets;
DROP TABLE IF EXISTS characters;
DROP TABLE IF EXISTS projects;
DROP TABLE IF EXISTS channels;

-- CHANNELS
CREATE TABLE channels (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  description     TEXT,
  niche           TEXT,
  genre           TEXT,
  target_audience TEXT NOT NULL DEFAULT 'indo',
  logo_url        TEXT,
  logo_r2_key     TEXT,
  brand_color     TEXT NOT NULL DEFAULT '#0C2C55',
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL,
  deleted_at      TEXT
);

-- PROJECTS
CREATE TABLE projects (
  id                     TEXT PRIMARY KEY,
  channel_id             TEXT NOT NULL REFERENCES channels(id),
  content_type           TEXT NOT NULL DEFAULT 'long',
  title                  TEXT NOT NULL,
  slug                   TEXT NOT NULL,
  description            TEXT,
  platform               TEXT NOT NULL DEFAULT 'youtube',
  status                 TEXT NOT NULL DEFAULT 'draft',
  thumbnail_url          TEXT,
  thumbnail_r2_key       TEXT,
  logline                TEXT,
  premise                TEXT,
  mood                   TEXT,
  color_palette          TEXT NOT NULL DEFAULT '[]',
  target_duration        INTEGER NOT NULL DEFAULT 180,
  estimated_upload_date  TEXT,
  created_at             TEXT NOT NULL,
  updated_at             TEXT NOT NULL,
  deleted_at             TEXT
);

CREATE INDEX idx_projects_channel ON projects(channel_id);
CREATE INDEX idx_projects_type ON projects(content_type);

-- CHARACTERS
CREATE TABLE characters (
  id          TEXT PRIMARY KEY,
  project_id  TEXT NOT NULL REFERENCES projects(id),
  name        TEXT NOT NULL,
  nickname    TEXT,
  role        TEXT NOT NULL DEFAULT 'supporting',
  description TEXT,
  color_tag   TEXT NOT NULL DEFAULT '#0C2C55',
  image_url   TEXT,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  deleted_at  TEXT
);

-- WORLD_ASSETS
CREATE TABLE world_assets (
  id           TEXT PRIMARY KEY,
  project_id   TEXT NOT NULL REFERENCES projects(id),
  type         TEXT NOT NULL,
  title        TEXT NOT NULL,
  description  TEXT,
  image_url    TEXT,
  image_r2_key TEXT,
  tags         TEXT NOT NULL DEFAULT '[]',
  sort_order   INTEGER NOT NULL DEFAULT 0,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL,
  deleted_at   TEXT
);

-- SCENES
CREATE TABLE scenes (
  id            TEXT PRIMARY KEY,
  project_id    TEXT NOT NULL REFERENCES projects(id),
  scene_number  INTEGER NOT NULL DEFAULT 1,
  title         TEXT NOT NULL,
  description   TEXT,
  location      TEXT,
  time_of_day   TEXT NOT NULL DEFAULT 'day',
  mood          TEXT,
  color_palette TEXT,
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL,
  deleted_at    TEXT
);

-- PANELS
CREATE TABLE panels (
  id            TEXT PRIMARY KEY,
  scene_id      TEXT NOT NULL REFERENCES scenes(id),
  project_id    TEXT NOT NULL REFERENCES projects(id),
  panel_number  INTEGER NOT NULL DEFAULT 1,
  shot_type     TEXT NOT NULL DEFAULT 'medium',
  camera_move   TEXT NOT NULL DEFAULT 'static',
  camera_angle  TEXT NOT NULL DEFAULT 'eye_level',
  action_desc   TEXT,
  dialog        TEXT,
  voice_over    TEXT,
  sfx           TEXT,
  music_note    TEXT,
  duration_sec  REAL NOT NULL DEFAULT 3.0,
  image_url     TEXT,
  image_r2_key  TEXT,
  image_type    TEXT NOT NULL DEFAULT 'none',
  status        TEXT NOT NULL DEFAULT 'empty',
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL,
  deleted_at    TEXT
);

CREATE INDEX idx_panels_scene ON panels(scene_id);
CREATE INDEX idx_panels_project ON panels(project_id);

-- PANEL_CHARACTERS
CREATE TABLE panel_characters (
  panel_id     TEXT NOT NULL REFERENCES panels(id),
  character_id TEXT NOT NULL REFERENCES characters(id),
  expression   TEXT,
  position     TEXT,
  PRIMARY KEY (panel_id, character_id)
);

-- PANEL_ASSETS
CREATE TABLE panel_assets (
  panel_id TEXT NOT NULL REFERENCES panels(id),
  asset_id TEXT NOT NULL REFERENCES world_assets(id),
  PRIMARY KEY (panel_id, asset_id)
);

-- SKETCHES
CREATE TABLE sketches (
  id            TEXT PRIMARY KEY,
  panel_id      TEXT NOT NULL UNIQUE REFERENCES panels(id),
  canvas_json   TEXT NOT NULL,
  thumbnail_b64 TEXT,
  canvas_width  INTEGER NOT NULL DEFAULT 960,
  canvas_height INTEGER NOT NULL DEFAULT 540,
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);

-- SYNC_LOG
CREATE TABLE sync_log (
  id         TEXT PRIMARY KEY,
  table_name TEXT NOT NULL,
  record_id  TEXT NOT NULL,
  operation  TEXT NOT NULL,
  payload    TEXT,
  synced     INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
