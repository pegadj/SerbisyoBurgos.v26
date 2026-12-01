-- Proof of vaccination (photo of the vaccination card) supplied by the resident in the pet survey.
ALTER TABLE animal_records
  ADD COLUMN IF NOT EXISTS vaccination_proof_file_id uuid REFERENCES files(id) ON DELETE SET NULL;
