-- Pet profiling: photo, markings and vaccination details on animal_records.
-- (breed, color, sex and birth_date already exist on the table from 001_schema.sql.)
ALTER TABLE animal_records
  ADD COLUMN IF NOT EXISTS photo_file_id           uuid REFERENCES files(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS markings               text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS vaccine_name            text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS last_vaccination_date  date,
  ADD COLUMN IF NOT EXISTS next_vaccination_due   date;
