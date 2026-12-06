ALTER TABLE enquiries
  ADD COLUMN IF NOT EXISTS request_id uuid,
  ADD COLUMN IF NOT EXISTS client_key text;

CREATE UNIQUE INDEX IF NOT EXISTS enquiries_request_id ON enquiries (request_id);
CREATE INDEX IF NOT EXISTS enquiries_client_recent ON enquiries (client_key, created_at);
