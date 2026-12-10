-- Version 1.8: teacher administrative details (TSC number) printed on every document.
-- Run once in the D1 Console. The app keeps working if you forget, but the TSC number cannot be saved until you do.
ALTER TABLE teacher_profiles ADD COLUMN tsc_number TEXT DEFAULT '';
