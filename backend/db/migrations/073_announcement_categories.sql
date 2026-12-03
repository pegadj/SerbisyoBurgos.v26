-- Announcement categories are now loaded from the database instead of being typed into the page.
ALTER TABLE reason_options DROP CONSTRAINT IF EXISTS reason_options_kind_check;
ALTER TABLE reason_options ADD CONSTRAINT reason_options_kind_check
  CHECK (kind IN ('appointment-category', 'certificate-purpose', 'indigency-purpose', 'announcement-category'));

INSERT INTO reason_options (kind, label, sort_order) VALUES
  ('announcement-category', 'Holiday Schedule', 1),
  ('announcement-category', 'Service Interruption', 2),
  ('announcement-category', 'Community News', 3),
  ('announcement-category', 'Emergency Alert', 4)
ON CONFLICT DO NOTHING;
