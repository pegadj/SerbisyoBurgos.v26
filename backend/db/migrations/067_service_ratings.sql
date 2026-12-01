-- Service rating and feedback: a resident rates a completed service request or appointment (once each).
CREATE TABLE IF NOT EXISTS service_ratings (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind             text NOT NULL CHECK (kind IN ('request', 'appointment')),
  related_id       uuid NOT NULL,
  reference_no     text NOT NULL DEFAULT '',
  service_label    text NOT NULL DEFAULT '',
  resident_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  rating           smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment          text NOT NULL DEFAULT '',
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (kind, related_id)
);
CREATE INDEX IF NOT EXISTS idx_service_ratings_created ON service_ratings (created_at DESC);
