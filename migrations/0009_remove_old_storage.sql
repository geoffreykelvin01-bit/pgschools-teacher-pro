-- OPTIONAL and DESTRUCTIVE. Run this ONLY after deploying version 1.0 and only if you do not need the old data.
-- It permanently deletes everything the older versions stored online: saved documents, lesson plans,
-- scheme rows, pasted curriculum sources, share links and assessment marks (which contained learners' names).
-- Version 1.0 no longer reads any of these tables.
DROP TABLE IF EXISTS assessments;
DROP TABLE IF EXISTS shares;
DROP TABLE IF EXISTS curriculum_sources;
DROP TABLE IF EXISTS quick_lessons;
DROP TABLE IF EXISTS lesson_tracks;
DROP TABLE IF EXISTS documents;
