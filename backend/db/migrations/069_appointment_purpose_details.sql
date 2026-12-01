-- Appointment: a free-text reason for the visit (the "Purpose of Appointment" details),
-- plus two more choices in the Purpose of Appointment list. Mode of Appointment is unchanged.
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS purpose_details text;

INSERT INTO reason_options (kind, label, sort_order) VALUES
  ('appointment-category', 'Meeting with the Barangay Captain', 10),
  ('appointment-category', 'Meeting with a Barangay Kagawad / Official', 11)
ON CONFLICT DO NOTHING;
