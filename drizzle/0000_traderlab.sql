CREATE TABLE feedback (owner TEXT NOT NULL, id TEXT NOT NULL, kind TEXT NOT NULL, rating TEXT, reason TEXT, category TEXT, message TEXT, context TEXT, created_at TEXT NOT NULL, PRIMARY KEY(owner,id));
--> statement-breakpoint
CREATE TABLE journal (owner TEXT NOT NULL, id TEXT NOT NULL, finished_at TEXT NOT NULL, entry TEXT NOT NULL, PRIMARY KEY(owner,id));
--> statement-breakpoint
CREATE INDEX journal_recent ON journal(owner,finished_at DESC);
--> statement-breakpoint
CREATE TABLE attempts (week TEXT NOT NULL, owner TEXT NOT NULL, alias TEXT NOT NULL, round INTEGER NOT NULL DEFAULT 0, actions TEXT NOT NULL DEFAULT '[]', score INTEGER, pnl REAL, PRIMARY KEY(week,owner));
--> statement-breakpoint
CREATE TABLE milestones (owner TEXT NOT NULL, event TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY(owner,event));
