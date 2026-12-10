-- Version 2.2: anonymous start-page and sign-up counts for the administrator. Run once in the D1 Console.
CREATE TABLE IF NOT EXISTS funnel_events (
 day TEXT NOT NULL,
 name TEXT NOT NULL,
 n INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY (day, name)
);
