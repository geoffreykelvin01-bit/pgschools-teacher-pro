-- Teacher-owned curriculum excerpts used as grounded AI reference material.
CREATE TABLE IF NOT EXISTS curriculum_sources (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title TEXT NOT NULL,
 curriculum TEXT DEFAULT '',
 subject TEXT DEFAULT '',
 class_name TEXT DEFAULT '',
 source_text TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS curriculum_sources_user_updated_idx ON curriculum_sources(user_id, updated_at DESC);
