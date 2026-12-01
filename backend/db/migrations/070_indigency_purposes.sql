-- Purposes for the Certificate of Indigency (its own dropdown list, separate from the general certificate purposes).
ALTER TABLE reason_options DROP CONSTRAINT IF EXISTS reason_options_kind_check;
ALTER TABLE reason_options ADD CONSTRAINT reason_options_kind_check
  CHECK (kind IN ('appointment-category', 'certificate-purpose', 'indigency-purpose'));

INSERT INTO reason_options (kind, label, sort_order) VALUES
  ('indigency-purpose', 'Board Exam', 1),
  ('indigency-purpose', 'Burial Assistance', 2),
  ('indigency-purpose', 'DOLE SPES', 3),
  ('indigency-purpose', 'Educational Assistance', 4),
  ('indigency-purpose', 'Emergency Shelter Assistance', 5),
  ('indigency-purpose', 'Financial Assistance', 6),
  ('indigency-purpose', 'Food Assistance', 7),
  ('indigency-purpose', 'Indigent Only', 8),
  ('indigency-purpose', 'Insolvency', 9),
  ('indigency-purpose', 'Low Income', 10),
  ('indigency-purpose', 'Medical Assistance', 11),
  ('indigency-purpose', 'Scholarship Assistance', 12)
ON CONFLICT DO NOTHING;
