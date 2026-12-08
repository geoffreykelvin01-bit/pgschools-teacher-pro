-- PGSchools Teacher Pro 1.0.1: remove learner-facing and assessment data
-- This is intentionally destructive for the removed document categories.
DELETE FROM documents WHERE type IN ('lesson-notes','assessment-record','class-register');
DROP TABLE IF EXISTS assessments;
-- Remove previously generated learner notes, worksheets and quizzes from legacy quick lessons.
UPDATE quick_lessons
SET content_json = json_remove(content_json, '$.extras')
WHERE json_valid(content_json) AND json_type(content_json, '$.extras') IS NOT NULL;
