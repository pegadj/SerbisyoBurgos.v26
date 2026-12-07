-- Application forms for services (e.g. First Time Jobseeker Certification):
--   service_catalog.form_fields     the questions a resident answers when requesting the service
--   service_catalog.extra_templates other printable forms of the service (Personal Information Sheet, Oath of Undertaking...)
--   service_requests.form_answers   what the resident answered, saved with the question text as it was at the time
ALTER TABLE service_catalog
  ADD COLUMN IF NOT EXISTS form_fields     jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS extra_templates jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE service_requests
  ADD COLUMN IF NOT EXISTS form_answers jsonb NOT NULL DEFAULT '[]'::jsonb;
