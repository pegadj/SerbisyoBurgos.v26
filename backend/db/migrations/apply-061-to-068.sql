-- SerbisyoBurgos: apply migrations 061 to 068 in one go.
-- Safe to run more than once (every statement uses IF NOT EXISTS / ON CONFLICT).
-- Run it on the SAME database your backend uses. It either applies everything or nothing (one transaction).

BEGIN;

-- ======================= 061_resident_photo.sql =======================
-- 2x2 ID photo of a resident, uploaded by staff (Resident Profiling / Add Resident).
-- Stored in the same `files` table as avatars and ID documents (category 'resident-photo').
-- Kept on `users` (like avatar_file_id) so it works even for residents without a resident_profiles row.
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS resident_photo_file_id uuid REFERENCES files(id) ON DELETE SET NULL;

-- ======================= 062_reason_options_validity.sql =======================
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

-- ======================= 063_pet_profile.sql =======================
-- Pet profiling: photo, markings and vaccination details on animal_records.
-- (breed, color, sex and birth_date already exist on the table from 001_schema.sql.)
ALTER TABLE animal_records
  ADD COLUMN IF NOT EXISTS photo_file_id           uuid REFERENCES files(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS markings               text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS vaccine_name            text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS last_vaccination_date  date,
  ADD COLUMN IF NOT EXISTS next_vaccination_due   date;

-- ======================= 064_pet_vaccine_proof.sql =======================
-- Proof of vaccination (photo of the vaccination card) supplied by the resident in the pet survey.
ALTER TABLE animal_records
  ADD COLUMN IF NOT EXISTS vaccination_proof_file_id uuid REFERENCES files(id) ON DELETE SET NULL;

-- ======================= 065_pet_proof_review.sql =======================
-- Vaccination claims made in the resident pet survey are reviewed by staff before the pet counts as vaccinated.
--   none     = nothing to review (staff-entered records, or not vaccinated)
--   pending  = resident says it is vaccinated and attached proof; waiting for staff approval
--   approved = staff checked the proof (animal_records.vaccinated is then true)
--   rejected = staff did not accept the proof
ALTER TABLE animal_records
  ADD COLUMN IF NOT EXISTS proof_status        text NOT NULL DEFAULT 'none' CHECK (proof_status IN ('none','pending','approved','rejected')),
  ADD COLUMN IF NOT EXISTS proof_reviewed_by   text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS proof_reviewed_at   timestamptz,
  ADD COLUMN IF NOT EXISTS proof_reject_reason text NOT NULL DEFAULT '';

-- ======================= 066_announcement_image_schedule.sql =======================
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

-- ======================= 067_service_ratings.sql =======================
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

-- ======================= 068_admin_role.sql =======================
-- The Barangay Administrator (admin) is a fourth portal next to resident, secretary (staff) and system-admin.
-- It only contains the system reports and analytics, so the secretary does not carry that workload.
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('resident','staff','admin','system-admin'));

-- Tell the migration script these are done, so it does not try them again.
CREATE TABLE IF NOT EXISTS schema_migrations (filename text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now());
INSERT INTO schema_migrations (filename) VALUES
  ('061_resident_photo.sql'),
  ('062_reason_options_validity.sql'),
  ('063_pet_profile.sql'),
  ('064_pet_vaccine_proof.sql'),
  ('065_pet_proof_review.sql'),
  ('066_announcement_image_schedule.sql'),
  ('067_service_ratings.sql'),
  ('068_admin_role.sql')
ON CONFLICT DO NOTHING;

COMMIT;
