/**
 * Changes the role of an EXISTING account, keeping its email, password and everything else.
 *
 *   node scripts/set-user-role.js <email> <role>
 *
 * role is one of: resident | staff | admin | system-admin
 *   staff        = Barangay Secretary portal
 *   admin        = Barangay Administrator portal (Reports & Analytics)
 *   system-admin = System Admin portal
 *
 * Run migration 068 first (node scripts/migrate-db.js) so the database accepts the "admin" role.
 * The person must log out and log in again afterwards: they are signed out automatically.
 */
require('dotenv').config();
const { connectPg, pool } = require('../src/config/pgClient');
const { User, USER_ROLES } = require('../src/models/User');

async function main() {
  const [, , email, role] = process.argv;
  if (!email || !role) {
    console.error('Usage: node scripts/set-user-role.js <email> <role>');
    console.error(`role must be one of: ${USER_ROLES.join(', ')}`);
    process.exit(1);
  }
  if (!USER_ROLES.includes(role)) {
    console.error(`Invalid role "${role}". Must be one of: ${USER_ROLES.join(', ')}`);
    process.exit(1);
  }

  await connectPg();
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    console.error(`No account found for ${normalizedEmail}. Check the spelling, or create it with scripts/create-test-user.js.`);
    await pool.end();
    process.exit(1);
  }

  const before = user.role;
  user.role = role;
  user.isActive = true;
  user.accountStatus = 'active';
  // Staff-style permission switches only make sense for the secretary and system admin.
  if (role === 'staff' || role === 'system-admin') {
    user.staffPermissions = user.staffPermissions || { dashboard: true, appointmentScheduling: true, requestProcessing: true, documentGenerator: true, residentProfiling: true };
  }
  // Signs out every session this account has open, so the new role takes effect at the next login.
  user.tokenVersion = Number(user.tokenVersion || 0) + 1;
  await user.save();

  console.log(`\nDone: ${user.email}`);
  console.log(`  role: ${before}  ->  ${user.role}`);
  console.log('Log out and log in again with the same password to open the new portal.');
  await pool.end();
  process.exit(0);
}

main().catch(async (err) => {
  console.error('Failed:', err.message || err);
  try { await pool.end(); } catch (_e) { /* ignore */ }
  process.exit(1);
});
