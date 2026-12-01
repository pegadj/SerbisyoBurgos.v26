#!/usr/bin/env node
/* eslint-disable no-console */
/**
 * Data retention for SerbisyoBurgos: keeps the database from growing forever.
 *
 *   node scripts/retention.js                         PREVIEW only: shows what would change, changes nothing
 *   node scripts/retention.js --apply                 really do it (asks you to type RETAIN first)
 *   node scripts/retention.js --apply --no-prompt     really do it without asking (for a scheduled job)
 *
 * Options (each can also be set as an environment variable)
 *   --records-months=24     RETENTION_RECORDS_MONTHS   finished requests/appointments older than this are processed
 *   --records-mode=anonymize|delete                    RETENTION_RECORDS_MODE
 *                           anonymize (default): keep the record for statistics (reference no., service, status, dates)
 *                                       but remove who it was for, the free-text purpose/notes/reasons and the
 *                                       resident's feedback comment.
 *                           delete: remove the request/appointment (and its rating) completely.
 *   --logs-months=12        RETENTION_LOGS_MONTHS      login/audit events and SMS log older than this are deleted
 *   --id-photo-days=0       RETENTION_ID_PHOTO_DAYS    ID verification photos (from the old self-registration) are deleted this many days
 *                                                      after upload, once the account is no longer "pending". Self-registration is off
 *                                                      (the barangay issues accounts), so 0 = remove them all now. Photos of accounts
 *                                                      still waiting for approval are never removed. They are NOT archived.
 *   --file-days=7           RETENTION_FILE_DAYS        uploaded files that NOTHING refers to and that are older than
 *                                                      this are deleted (failed registrations, replaced photos)
 *
 * Two-stage retention: residents stop seeing finished items 30 days after they were finished (done by the server at read
 * time, RESIDENT_ARCHIVE_DAYS in src/server.js, nothing changed in the database). This script is the barangay-side step:
 * after 24 months the record is anonymized.
 *
 * Age is counted from the date a request was submitted, and from the visit date for an appointment.
 * Only FINISHED records are ever touched (Completed, Rejected, Cancelled). Pending / in-progress ones are never
 * changed. Expired password-reset codes (more than a day old) are always cleared.
 *
 * Before anything is changed in --apply mode, the affected rows are saved to scripts/retention-output/ so the work
 * can be checked or undone by hand. Those files contain personal data: keep them private, then delete them when the
 * barangay no longer needs them. Also take a normal backup first (node scripts/backup-db.js).
 *
 * The retention periods are the barangay's decision. Confirm them with the barangay / DILG guidance before use.
 */
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const FINAL_STATUSES = ['Completed', 'Rejected', 'Cancelled'];
const LOG_TABLES = ['auth_audit_events', 'portal_audit_events', 'sms_log'];

function parseOptions(argv, env) {
  const get = (name, envName, fallback) => {
    const hit = argv.find((a) => a.startsWith(`--${name}=`));
    const raw = hit ? hit.slice(name.length + 3) : env[envName];
    return raw === undefined || raw === '' ? fallback : raw;
  };
  const posInt = (value, label, min = 1) => {
    const n = Number(value);
    if (!Number.isInteger(n) || n < min) throw new Error(`${label} must be a whole number of ${min} or more (got "${value}").`);
    return n;
  };
  const mode = String(get('records-mode', 'RETENTION_RECORDS_MODE', 'anonymize')).toLowerCase();
  if (mode !== 'anonymize' && mode !== 'delete') throw new Error('--records-mode must be "anonymize" or "delete".');
  return {
    apply: argv.includes('--apply'),
    noPrompt: argv.includes('--no-prompt'),
    recordsMonths: posInt(get('records-months', 'RETENTION_RECORDS_MONTHS', 24), '--records-months'),
    recordsMode: mode,
    logsMonths: posInt(get('logs-months', 'RETENTION_LOGS_MONTHS', 12), '--logs-months'),
    idPhotoDays: posInt(get('id-photo-days', 'RETENTION_ID_PHOTO_DAYS', 0), '--id-photo-days', 0),
    fileDays: posInt(get('file-days', 'RETENTION_FILE_DAYS', 7), '--file-days')
  };
}

async function tableExists(db, name) {
  const { rows } = await db.query('SELECT to_regclass($1) AS t', [`public.${name}`]);
  return rows[0].t !== null;
}

/** Every column in the database that points at the `files` table (so new features are covered automatically). */
async function fileReferenceColumns(db) {
  const { rows } = await db.query(`
    SELECT table_name, column_name FROM information_schema.columns
    WHERE table_schema = 'public' AND column_name LIKE '%file\\_id' AND table_name <> 'files'`);
  return rows.map((r) => ({ table: r.table_name, column: r.column_name }));
}

const NOTE_STRIP_SQL = `
  (SELECT COALESCE(jsonb_agg(CASE WHEN jsonb_typeof(e) = 'object' THEN e - 'note' ELSE e END), '[]'::jsonb)
     FROM jsonb_array_elements(status_timeline) AS e)`;

/** Work out what is affected. Returns the plan with counts and the ids to process. */
async function buildPlan(db, opts) {
  const plan = { opts, notes: [] };

  plan.resetCodes = (await tableExists(db, 'password_reset_codes'))
    ? Number((await db.query(`SELECT count(*)::int AS n FROM password_reset_codes WHERE expires_at < now() - interval '1 day'`)).rows[0].n)
    : 0;

  plan.logs = {};
  for (const t of LOG_TABLES) {
    if (!(await tableExists(db, t))) continue;
    plan.logs[t] = Number((await db.query(`SELECT count(*)::int AS n FROM ${t} WHERE created_at < now() - ($1 || ' months')::interval`, [String(opts.logsMonths)])).rows[0].n);
  }

  // Finished requests and appointments past the retention period.
  const monthsParam = String(opts.recordsMonths);
  const stillPersonal = opts.recordsMode === 'anonymize';
  plan.requests = (await db.query(
    `SELECT id, reference_no, purpose, status, resident_user_id, status_timeline, created_at
       FROM service_requests
      WHERE status = ANY($1) AND created_at < now() - ($2 || ' months')::interval
        ${stillPersonal ? 'AND (resident_user_id IS NOT NULL OR purpose IS NOT NULL OR EXISTS (SELECT 1 FROM jsonb_array_elements(status_timeline) AS e WHERE jsonb_typeof(e) = \'object\' AND e ? \'note\'))' : ''}`,
    [FINAL_STATUSES, monthsParam])).rows;
  plan.appointments = (await db.query(
    `SELECT id, reference_no, purpose, notes, purpose_details, status, resident_user_id, status_timeline, appointment_date
       FROM appointments
      WHERE status = ANY($1) AND appointment_date < (now() - ($2 || ' months')::interval)::date
        ${stillPersonal ? 'AND (resident_user_id IS NOT NULL OR notes IS NOT NULL OR purpose_details IS NOT NULL OR EXISTS (SELECT 1 FROM jsonb_array_elements(status_timeline) AS e WHERE jsonb_typeof(e) = \'object\' AND e ? \'note\'))' : ''}`,
    [FINAL_STATUSES, monthsParam])).rows;

  // Ratings that belong to those records (delete mode) or are older than the period (anonymize mode).
  if (await tableExists(db, 'service_ratings')) {
    if (opts.recordsMode === 'delete') {
      plan.ratings = (await db.query(
        `SELECT id, kind, related_id, reference_no, rating, comment, resident_user_id, created_at FROM service_ratings
          WHERE (kind = 'request' AND related_id = ANY($1::uuid[])) OR (kind = 'appointment' AND related_id = ANY($2::uuid[]))`,
        [plan.requests.map((r) => r.id), plan.appointments.map((a) => a.id)])).rows;
    } else {
      plan.ratings = (await db.query(
        `SELECT id, kind, related_id, reference_no, rating, comment, resident_user_id, created_at FROM service_ratings
          WHERE created_at < now() - ($1 || ' months')::interval AND (resident_user_id IS NOT NULL OR comment <> '')`,
        [monthsParam])).rows;
    }
  } else plan.ratings = [];

  // ID verification photos of accounts that are no longer pending (nothing in the system uses them after the check).
  plan.idPhotos = (await db.query(
    `SELECT f.id AS file_id, f.filename, f.size_bytes, u.email
       FROM users u JOIN files f ON f.id = u.identity_verification_file_id
      WHERE u.account_status <> 'pending' AND f.created_at < now() - ($1 || ' days')::interval`,
    [String(opts.idPhotoDays)])).rows;

  // Uploaded files that nothing refers to.
  const refs = await fileReferenceColumns(db);
  const union = refs.length
    ? refs.map((r) => `SELECT ${r.column} AS id FROM ${r.table} WHERE ${r.column} IS NOT NULL`).join(' UNION ')
    : 'SELECT NULL::uuid AS id WHERE false';
  plan.orphanFilesSql = `FROM files WHERE id NOT IN (${union}) AND created_at < now() - ($1 || ' days')::interval`;
  const orphans = (await db.query(`SELECT count(*)::int AS n, COALESCE(sum(size_bytes), 0)::bigint AS bytes ${plan.orphanFilesSql}`, [String(opts.fileDays)])).rows[0];
  plan.orphanFiles = { count: Number(orphans.n), bytes: Number(orphans.bytes) };

  const totals = (await db.query(`SELECT count(*)::int AS n, COALESCE(sum(size_bytes), 0)::bigint AS bytes FROM files`)).rows[0];
  plan.allFiles = { count: Number(totals.n), bytes: Number(totals.bytes) };
  return plan;
}

const mb = (bytes) => `${(bytes / 1048576).toFixed(1)} MB`;

function printPlan(plan, log) {
  const { opts } = plan;
  const verb = opts.recordsMode === 'delete' ? 'DELETED' : 'ANONYMIZED (personal details removed, statistics kept)';
  log(`Retention settings: records ${opts.recordsMonths} months (${opts.recordsMode}), logs ${opts.logsMonths} months, ID photos ${opts.idPhotoDays} days, unused files ${opts.fileDays} days.\n`);
  log(`Finished requests to be ${verb}:     ${plan.requests.length}`);
  log(`Finished appointments to be ${verb}: ${plan.appointments.length}`);
  log(`Ratings/feedback ${opts.recordsMode === 'delete' ? 'to be deleted' : 'whose comment and resident link will be removed'}: ${plan.ratings.length}`);
  Object.entries(plan.logs).forEach(([t, n]) => log(`${t.padEnd(20)} rows older than ${opts.logsMonths} months to delete: ${n}`));
  log(`Expired password-reset codes to delete:    ${plan.resetCodes}`);
  log(`ID verification photos to delete:         ${plan.idPhotos.length} (${mb(plan.idPhotos.reduce((n, f) => n + Number(f.size_bytes), 0))}) - not archived`);
  log(`Unused uploaded files to delete:           ${plan.orphanFiles.count} (${mb(plan.orphanFiles.bytes)})`);
  log(`(All uploaded files now: ${plan.allFiles.count}, ${mb(plan.allFiles.bytes)})`);
}

function writeSnapshot(plan, dir, now) {
  fs.mkdirSync(dir, { recursive: true });
  const stamp = now.toISOString().replace(/[:.]/g, '-');
  const file = path.join(dir, `retention-${stamp}.json`);
  const slim = (rows) => rows.map((r) => ({ ...r }));
  fs.writeFileSync(file, JSON.stringify({
    createdAt: now.toISOString(),
    settings: plan.opts,
    note: 'Rows as they were BEFORE retention ran. Contains personal data: keep private.',
    requests: slim(plan.requests),
    appointments: slim(plan.appointments),
    ratings: slim(plan.ratings),
    idPhotosDeleted: plan.idPhotos.map((f) => ({ fileId: f.file_id, filename: f.filename, sizeBytes: Number(f.size_bytes), accountEmail: f.email }))
  }, null, 2));
  return file;
}

async function archiveLogs(db, plan, dir, now) {
  const written = [];
  const stamp = now.toISOString().replace(/[:.]/g, '-');
  for (const [table, n] of Object.entries(plan.logs)) {
    if (!n) continue;
    const { rows } = await db.query(`SELECT * FROM ${table} WHERE created_at < now() - ($1 || ' months')::interval ORDER BY created_at`, [String(plan.opts.logsMonths)]);
    const file = path.join(dir, `${table}-${stamp}.ndjson`);
    fs.writeFileSync(file, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
    written.push(file);
  }
  return written;
}

/** Make the changes. Runs inside one transaction: if anything fails, nothing is changed. */
async function applyPlan(db, plan) {
  const { opts } = plan;
  const done = {};
  await db.query('BEGIN');
  try {
    const reqIds = plan.requests.map((r) => r.id);
    const aptIds = plan.appointments.map((a) => a.id);

    if (opts.recordsMode === 'delete') {
      done.ratings = plan.ratings.length
        ? (await db.query('DELETE FROM service_ratings WHERE id = ANY($1::uuid[])', [plan.ratings.map((r) => r.id)])).rowCount : 0;
      done.requests = reqIds.length ? (await db.query('DELETE FROM service_requests WHERE id = ANY($1::uuid[])', [reqIds])).rowCount : 0;
      done.appointments = aptIds.length ? (await db.query('DELETE FROM appointments WHERE id = ANY($1::uuid[])', [aptIds])).rowCount : 0;
    } else {
      done.requests = reqIds.length ? (await db.query(
        `UPDATE service_requests SET resident_user_id = NULL, purpose = NULL, status_timeline = ${NOTE_STRIP_SQL} WHERE id = ANY($1::uuid[])`, [reqIds])).rowCount : 0;
      done.appointments = aptIds.length ? (await db.query(
        `UPDATE appointments SET resident_user_id = NULL, notes = NULL, purpose_details = NULL, status_timeline = ${NOTE_STRIP_SQL} WHERE id = ANY($1::uuid[])`, [aptIds])).rowCount : 0;
      done.ratings = plan.ratings.length ? (await db.query(
        `UPDATE service_ratings SET comment = '', resident_user_id = NULL WHERE id = ANY($1::uuid[])`, [plan.ratings.map((r) => r.id)])).rowCount : 0;
    }

    done.logs = {};
    for (const t of Object.keys(plan.logs)) {
      done.logs[t] = (await db.query(`DELETE FROM ${t} WHERE created_at < now() - ($1 || ' months')::interval`, [String(opts.logsMonths)])).rowCount;
    }
    if (await tableExists(db, 'password_reset_codes')) {
      done.resetCodes = (await db.query(`DELETE FROM password_reset_codes WHERE expires_at < now() - interval '1 day'`)).rowCount;
    }
    // The users' identity_verification_file_id is cleared automatically (foreign key ON DELETE SET NULL).
    done.idPhotos = plan.idPhotos.length
      ? (await db.query('DELETE FROM files WHERE id = ANY($1::uuid[])', [plan.idPhotos.map((f) => f.file_id)])).rowCount : 0;
    done.files = (await db.query(`DELETE ${plan.orphanFilesSql}`, [String(opts.fileDays)])).rowCount;
    await db.query('COMMIT');
  } catch (e) {
    await db.query('ROLLBACK');
    throw e;
  }
  return done;
}

async function confirm() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await new Promise((res) => rl.question('\nType RETAIN (capitals) to apply these changes: ', res));
  rl.close();
  return answer.trim() === 'RETAIN';
}

async function main() {
  require('dotenv').config();
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set (check your .env).');
  const opts = parseOptions(process.argv.slice(2), process.env);
  const { pool } = require('../src/config/pgClient');
  const db = await pool.connect();
  try {
    const plan = await buildPlan(db, opts);
    printPlan(plan, console.log);
    if (!opts.apply) {
      console.log('\nPREVIEW ONLY - nothing was changed. Re-run with --apply to do it.');
      return;
    }
    if (!opts.noPrompt && !(await confirm())) { console.log('Cancelled. Nothing was changed.'); return; }

    const dir = path.join(__dirname, 'retention-output');
    const now = new Date();
    const snapshot = writeSnapshot(plan, dir, now);
    const logFiles = await archiveLogs(db, plan, dir, now);
    console.log(`\nSaved a copy of the affected rows to ${snapshot}${logFiles.length ? ` and ${logFiles.length} log archive file(s)` : ''}.`);

    const done = await applyPlan(db, plan);
    console.log('\nDone.', JSON.stringify(done));
    console.log('Note: the database host may only give the freed space back after a vacuum (VACUUM FULL files;).');
  } finally {
    db.release();
    await pool.end();
  }
}

module.exports = { parseOptions, buildPlan, applyPlan, printPlan, writeSnapshot, archiveLogs };

if (require.main === module) {
  main().catch((e) => { console.error('\nFAILED (nothing was changed):', e.message); process.exit(1); });
}