CREATE TABLE IF NOT EXISTS requests (
  id TEXT PRIMARY KEY,
  source_hash TEXT NOT NULL,
  request_id TEXT,
  supplier TEXT,
  amount REAL,
  currency TEXT,
  issues TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('review', 'approved')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  reviewed_at TEXT
) STRICT;

CREATE VIEW IF NOT EXISTS intake_metrics AS
SELECT COUNT(*) AS received,
       COUNT(*) FILTER (WHERE status = 'review') AS awaiting_review,
       COUNT(*) FILTER (WHERE reviewed_at IS NOT NULL) AS approved_by_reviewer,
       COUNT(*) FILTER (WHERE status = 'approved' AND reviewed_at IS NULL) AS approved_by_rules,
       AVG(CASE WHEN reviewed_at IS NOT NULL
           THEN (julianday(reviewed_at) - julianday(created_at)) * 86400 END) AS mean_review_seconds
FROM requests;
