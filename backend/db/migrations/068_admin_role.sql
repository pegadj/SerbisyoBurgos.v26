-- The Barangay Administrator (admin) is a fourth portal next to resident, secretary (staff) and system-admin.
-- It only contains the system reports and analytics, so the secretary does not carry that workload.
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('resident','staff','admin','system-admin'));
