CREATE TABLE IF NOT EXISTS runs (
  id TEXT PRIMARY KEY NOT NULL,
  started_at TEXT NOT NULL,
  progress INTEGER NOT NULL,
  purged_at TEXT
);

CREATE TABLE IF NOT EXISTS subscribers (
  email TEXT PRIMARY KEY NOT NULL,
  consent_at TEXT NOT NULL,
  run_id TEXT NOT NULL REFERENCES runs(id)
);
