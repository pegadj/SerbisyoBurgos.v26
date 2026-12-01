-- 2x2 ID photo of a resident, uploaded by staff (Resident Profiling / Add Resident).
-- Stored in the same `files` table as avatars and ID documents (category 'resident-photo').
-- Kept on `users` (like avatar_file_id) so it works even for residents without a resident_profiles row.
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS resident_photo_file_id uuid REFERENCES files(id) ON DELETE SET NULL;
