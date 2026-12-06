CREATE TABLE IF NOT EXISTS enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  locale text NOT NULL CHECK (locale IN ('nl', 'en')),
  name text NOT NULL,
  email text,
  phone text,
  location text NOT NULL,
  property_type text NOT NULL CHECK (property_type IN ('apartment', 'house', 'building', 'other')),
  message text,
  CHECK (email IS NOT NULL OR phone IS NOT NULL)
);
