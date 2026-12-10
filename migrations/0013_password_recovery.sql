-- Version 1.9: teachers can reset their own password with a recovery question. Run once in the D1 Console.
ALTER TABLE users ADD COLUMN recovery_question TEXT DEFAULT '';
ALTER TABLE users ADD COLUMN recovery_hash TEXT DEFAULT '';
ALTER TABLE users ADD COLUMN recovery_salt TEXT DEFAULT '';
