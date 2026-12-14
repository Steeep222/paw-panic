-- parties.content holds stage (0..7 or arena 8), rule and the current arena state.
-- Older rows without rule/arena default to the race rules and an empty arena.
-- runners.frame holds movement, skills, inventory, projectiles and hit receipts.
CREATE TABLE IF NOT EXISTS parties (
 code TEXT PRIMARY KEY NOT NULL, revision INTEGER NOT NULL DEFAULT 0,
 touched INTEGER NOT NULL, content TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS party_time ON parties(touched);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS runners (
 code TEXT NOT NULL, seat INTEGER NOT NULL, race INTEGER NOT NULL,
 touched INTEGER NOT NULL, frame TEXT NOT NULL, finish INTEGER,
 PRIMARY KEY(code,seat));
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS runner_time ON runners(touched);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS race_frames ON runners(code,race,seat);
