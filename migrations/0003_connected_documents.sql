-- Connect lesson plans and records of work to their source scheme of work.
ALTER TABLE documents ADD COLUMN parent_document_id TEXT REFERENCES documents(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS documents_parent_idx ON documents(parent_document_id);
