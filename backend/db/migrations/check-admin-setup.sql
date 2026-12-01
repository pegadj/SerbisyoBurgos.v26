-- 1) Does the role constraint allow 'admin'? (look for 'admin' in the definition)
SELECT conname, pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE conrelid = 'users'::regclass AND conname = 'users_role_check';

-- 2) Did migration 068 get recorded? (table name may differ; adjust if it errors)
-- SELECT * FROM schema_migrations WHERE filename LIKE '068%';

-- 3) What role does the admin account really have?
SELECT email, role, is_active, account_status, token_version
FROM users
WHERE email = lower('PUT_ADMIN_EMAIL_HERE');
