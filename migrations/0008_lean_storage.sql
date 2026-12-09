-- Version 1.0: lesson plans and class settings now live on the teacher's phone.
-- The server keeps only a tiny list of files the teacher saved (a few hundred bytes each, newest 100 per teacher).
CREATE TABLE IF NOT EXISTS history (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 kind TEXT NOT NULL DEFAULT 'document',
 title TEXT NOT NULL,
 class_name TEXT DEFAULT '',
 subject TEXT DEFAULT '',
 term TEXT DEFAULT '',
 count INTEGER NOT NULL DEFAULT 1,
 format TEXT NOT NULL DEFAULT 'pdf',
 file TEXT DEFAULT '',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS history_user_idx ON history(user_id, created_at DESC);
