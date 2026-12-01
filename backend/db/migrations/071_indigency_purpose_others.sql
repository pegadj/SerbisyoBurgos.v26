-- "Others" for the Certificate of Indigency purposes (lets the resident type their own purpose).
INSERT INTO reason_options (kind, label, sort_order) VALUES
  ('indigency-purpose', 'Others', 99)
ON CONFLICT DO NOTHING;
