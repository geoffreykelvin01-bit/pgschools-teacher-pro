-- Version 2.3: records when a teacher ticked the box agreeing to the Terms and Privacy notice. Run once in the D1 Console.
ALTER TABLE users ADD COLUMN terms_accepted_at TEXT DEFAULT '';
