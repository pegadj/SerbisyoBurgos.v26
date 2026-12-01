-- Announcements: optional picture and scheduled posting.
--   publish_at NULL   = visible as soon as it is posted
--   publish_at <date> = hidden from residents until that time (a background job then sends the SMS and live update)
ALTER TABLE community_announcements
  ADD COLUMN IF NOT EXISTS image_file_id        uuid REFERENCES files(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS publish_at          timestamptz,
  ADD COLUMN IF NOT EXISTS scheduled_sms       boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS scheduled_sms_puroks text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS scheduled_done_at   timestamptz;
CREATE INDEX IF NOT EXISTS idx_announcements_publish_at ON community_announcements (publish_at) WHERE publish_at IS NOT NULL;
