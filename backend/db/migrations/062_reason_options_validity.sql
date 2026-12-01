-- Step 2 revisions: appointment categories, certificate purposes dropdown, certificate validity.

-- Certificate validity shown to staff and residents (e.g. "3 months", "6 months", "1 year").
ALTER TABLE service_catalog ADD COLUMN IF NOT EXISTS validity text NOT NULL DEFAULT '';
UPDATE service_catalog SET validity = '3 months'
 WHERE validity = '' AND lower(service_name) = 'barangay clearance';

-- Reason for booking an appointment (the existing appointment_purposes list is now the "Mode of Appointment").
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS category text;

-- Predefined dropdown lists: kind = 'appointment-category' (reason for booking)
--                            kind = 'certificate-purpose' (reason for requesting a certificate)
CREATE TABLE IF NOT EXISTS reason_options (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind        text    NOT NULL CHECK (kind IN ('appointment-category', 'certificate-purpose')),
  label       text    NOT NULL,
  sort_order  integer NOT NULL DEFAULT 0,
  archived_at timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_reason_options_active ON reason_options (kind, lower(label)) WHERE archived_at IS NULL;

INSERT INTO reason_options (kind, label, sort_order) VALUES
  ('appointment-category', 'Barangay Clearance / Certificate', 1),
  ('appointment-category', 'Certificate of Indigency', 2),
  ('appointment-category', 'Barangay ID', 3),
  ('appointment-category', 'Business Clearance / Permit', 4),
  ('appointment-category', 'Complaint / Blotter', 5),
  ('appointment-category', 'Mediation / Lupon', 6),
  ('appointment-category', 'Financial / Medical Assistance', 7),
  ('appointment-category', 'Animal Vaccination / Pet Registration', 8),
  ('appointment-category', 'Consultation / Inquiry', 9),
  ('appointment-category', 'Others', 99),
  ('certificate-purpose', 'Employment', 1),
  ('certificate-purpose', 'Scholarship', 2),
  ('certificate-purpose', 'School Enrollment', 3),
  ('certificate-purpose', 'Medical Assistance', 4),
  ('certificate-purpose', 'Financial Assistance', 5),
  ('certificate-purpose', 'Loan Application', 6),
  ('certificate-purpose', 'Business Requirement', 7),
  ('certificate-purpose', 'Travel / Passport', 8),
  ('certificate-purpose', 'Legal / Court Requirement', 9),
  ('certificate-purpose', 'Government Assistance / Program', 10),
  ('certificate-purpose', 'Others', 99)
ON CONFLICT DO NOTHING;
