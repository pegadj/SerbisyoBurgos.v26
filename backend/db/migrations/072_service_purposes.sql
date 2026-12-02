-- Purposes per service (Portal Configuration > Service Management > Configure).
-- Each service keeps its own list of purposes that residents pick from when requesting it.
-- Existing services are seeded with the lists they were already using ("Others" is added automatically by the form).
-- Run with:  node scripts/migrate-db.js

ALTER TABLE service_catalog ADD COLUMN IF NOT EXISTS purposes text[] DEFAULT '{}';

UPDATE service_catalog SET purposes = ARRAY(
  SELECT label FROM reason_options
   WHERE kind = 'indigency-purpose' AND archived_at IS NULL AND lower(label) <> 'others'
   ORDER BY sort_order, label)
 WHERE (purposes IS NULL OR cardinality(purposes) = 0) AND service_name ILIKE '%indigen%';

UPDATE service_catalog SET purposes = ARRAY(
  SELECT label FROM reason_options
   WHERE kind = 'certificate-purpose' AND archived_at IS NULL AND lower(label) <> 'others'
   ORDER BY sort_order, label)
 WHERE purposes IS NULL OR cardinality(purposes) = 0;
