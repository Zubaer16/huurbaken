BEGIN;

-- Remove the obsolete review marker without deleting any enquiries.
ALTER TABLE enquiries DROP CONSTRAINT IF EXISTS enquiries_review_fixture;
DROP INDEX IF EXISTS enquiries_review_recent;
ALTER TABLE enquiries DROP COLUMN IF EXISTS is_review;
CREATE INDEX IF NOT EXISTS enquiries_admin_order ON enquiries (created_at DESC, id DESC);
ALTER TABLE enquiries ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS admin_login_limits (
  client_key text PRIMARY KEY,
  window_start timestamptz NOT NULL DEFAULT now(),
  attempts integer NOT NULL CHECK (attempts BETWEEN 1 AND 6)
);
ALTER TABLE admin_login_limits ENABLE ROW LEVEL SECURITY;
-- The old table holds only technical counters. Keep it for compatibility with
-- migration 004 and the previous deployment until the new app is live.
COMMIT;
