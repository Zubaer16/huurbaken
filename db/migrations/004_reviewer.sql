BEGIN;

-- Existing/public rows are private by default. Only the authenticated, controlled
-- fixture workflow can set this marker; it is never accepted from public JSON.
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS is_review boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS enquiries_review_recent ON enquiries (created_at DESC, id DESC) WHERE is_review;
ALTER TABLE enquiries ENABLE ROW LEVEL SECURITY;

-- A database backstop prevents accidental publication of arbitrary contact data.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'enquiries_review_fixture' AND conrelid = 'enquiries'::regclass) THEN
    ALTER TABLE enquiries ADD CONSTRAINT enquiries_review_fixture CHECK (
      NOT is_review OR (
        name = 'Huurbaken Demo Owner' AND email IS NOT DISTINCT FROM 'owner@example.com'
        AND phone IS NULL AND location = 'Leipzig (demo)'
        AND message IS NOT DISTINCT FROM 'Fictional review enquiry.'
      )
    );
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS reviewer_login_limits (
  client_key text PRIMARY KEY,
  window_start timestamptz NOT NULL DEFAULT now(),
  attempts integer NOT NULL CHECK (attempts BETWEEN 1 AND 6)
);
ALTER TABLE reviewer_login_limits ENABLE ROW LEVEL SECURITY;
COMMIT;
