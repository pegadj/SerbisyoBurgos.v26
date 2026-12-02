/**
 * Teaches SB Assistant about Barangay Burgos itself (location, history, officials, programs, facilities,
 * hotlines, events), even things that have nothing to do with the portal.
 *
 * The information is read from  src/config/barangayProfile.js  (the same file the landing page uses).
 * Fill that file in first, then run:
 *
 *   node scripts/seed-barangay-knowledge.js            # add new answers; never touches FAQs that already exist
 *   node scripts/seed-barangay-knowledge.js --refresh  # also rewrite the answers of the FAQs this script made, using the
 *                                                      # current profile (use it after you EDIT the profile file; it
 *                                                      # overwrites hand-edits made to those same FAQ entries)
 *
 * Fields left empty in the profile are skipped, and listed at the end so you know what is still missing.
 * Office hours, contact details, fees and requirements are not handled here: the chatbot reads those live.
 */
require('dotenv').config();
const { connectPg, pool } = require('../src/config/pgClient');
const { FaqEntry } = require('../src/models/FaqEntry');
const profile = require('../src/config/barangayProfile');

const REFRESH = process.argv.includes('--refresh');
const filled = (v) => typeof v === 'string' && v.trim().length > 0;
const list = (items) => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

// Answers that were removed on purpose (resident numbers are kept private). Deleted from the FAQ list if an earlier run added them.
const RETIRED_QUESTIONS = [
  'How many people live in Barangay Burgos? / Ilan ang nakatira sa Barangay Burgos?',
  'Which barangays are beside Barangay Burgos? / Anong mga barangay ang katabi ng Burgos?'
];

const entries = [];
const missing = [];
const add = (question, answer, keywords) => entries.push({ category: 'general', question, answer, keywords });

// ---- facts that are already filled in ---------------------------------------------------------------------------
const place = `Barangay ${profile.name.replace(/^Barangay\s+/i, '')}`;
add(
  'Where is Barangay Burgos? / Saan matatagpuan ang Barangay Burgos?',
  `${profile.about} For the exact address of the barangay hall, see Contact Us.`,
  ['where', 'location', 'saan', 'matatagpuan', 'barangay burgos', 'burgos', 'san marcelino', 'zambales', 'poblacion', 'lokasyon', 'address']
);
if (profile.municipalityFacts?.barangayCount) {
  add(
    'How many barangays are in San Marcelino? / Ilang barangay ang nasa San Marcelino?',
    `The Municipality of San Marcelino has ${profile.municipalityFacts.barangayCount} barangays, and ${place} is one of them.`,
    ['how many barangays', 'barangays in san marcelino', 'ilang barangay', 'san marcelino', 'bilang ng barangay']
  );
}
if (filled(profile.municipalityFacts?.nameOrigin)) {
  add(
    'Why is the town called San Marcelino? / Bakit San Marcelino ang pangalan ng bayan?',
    profile.municipalityFacts.nameOrigin,
    ['san marcelino', 'name', 'origin', 'why called', 'pangalan', 'bakit', 'patron saint', 'santo', 'guillermo', 'marcelino']
  );
}

// ---- things the barangay still has to fill in ---------------------------------------------------------------------
if (filled(profile.history)) {
  add('What is the history of Barangay Burgos? / Ano ang kasaysayan ng Barangay Burgos?', profile.history.trim(),
    ['history', 'kasaysayan', 'origin', 'how it started', 'poblacion', 'past', 'nakaraan', 'founded', 'itinatag']);
} else missing.push('history');

if (filled(profile.mission)) {
  add('What is the mission and vision of the barangay? / Ano ang misyon at bisyon ng barangay?', profile.mission.trim(),
    ['mission', 'vision', 'misyon', 'bisyon', 'goal', 'layunin']);
} else missing.push('mission');

const officials = (profile.officials || []).filter((o) => filled(o.name) && filled(o.position));
if (officials.length) {
  add('Who are the barangay officials? / Sino-sino ang mga opisyal ng barangay?',
    `The officials of ${place} are: ${officials.map((o) => `${o.position}: ${o.name}`).join('; ')}.`,
    ['officials', 'opisyal', 'sino', 'barangay council', 'kagawad', 'sk', 'secretary', 'treasurer', 'treasurer', 'council', 'konseho']);
  for (const o of officials) {
    if (/punong barangay|barangay captain|kapitan/i.test(o.position)) {
      add('Who is the Punong Barangay (barangay captain)? / Sino ang Punong Barangay (kapitan)?',
        `The ${o.position.trim()} of ${place} is ${o.name}.`,
        ['captain', 'kapitan', 'punong barangay', 'barangay captain', 'head', 'leader', 'pinuno', 'sino ang kapitan']);
    }
  }
} else missing.push('officials');

const programs = (profile.programs || []).filter((x) => filled(x.title) && filled(x.description));
if (programs.length) {
  add('What programs does the barangay have? / Anong mga programa ang mayroon ang barangay?',
    `Programs of ${place}: ${programs.map((x) => `${x.title}: ${x.description}`).join(' | ')}`,
    ['programs', 'programa', 'projects', 'proyekto', 'assistance', 'tulong', 'activities', 'aktibidad']);
  for (const x of programs) {
    add(`What is the ${x.title}? / Ano ang ${x.title}?`, `${x.title}: ${x.description}`, ['program', 'programa', ...x.title.toLowerCase().split(/\s+/).filter((w) => w.length > 3)]);
  }
} else missing.push('programs');

const facilities = (profile.facilities || []).filter((x) => filled(x.name) && filled(x.description));
if (facilities.length) {
  add('What facilities are in Barangay Burgos? / Anong mga pasilidad ang nasa Barangay Burgos?',
    `Facilities in ${place}: ${facilities.map((x) => `${x.name}: ${x.description}`).join(' | ')}`,
    ['facilities', 'pasilidad', 'health center', 'school', 'paaralan', 'covered court', 'chapel', 'simbahan', 'market', 'palengke', 'saan', 'where']);
  for (const x of facilities) {
    add(`Where is the ${x.name}? / Saan ang ${x.name}?`, `${x.name}: ${x.description}`, ['where', 'saan', 'location', ...x.name.toLowerCase().split(/\s+/).filter((w) => w.length > 3)]);
  }
} else missing.push('facilities');

const hotlines = (profile.hotlines || []).filter((x) => filled(x.name) && filled(x.number));
if (hotlines.length) {
  add('What are the emergency and hotline numbers? / Ano ang mga emergency at hotline numbers?',
    `For emergencies call 911. Local numbers: ${hotlines.map((x) => `${x.name}: ${x.number}`).join('; ')}.`,
    ['hotline', 'emergency', 'number', 'numero', '911', 'pulis', 'police', 'sunog', 'fire', 'ambulansya', 'ambulance', 'tanod', 'rescue', 'saklolo', 'tawag']);
} else missing.push('hotlines');

const events = (profile.events || []).filter((x) => filled(x.title) && filled(x.description));
if (events.length) {
  add('What events does the barangay hold? / Anong mga kaganapan ang ginaganap sa barangay?',
    `Events in ${place}: ${events.map((x) => `${x.title}${filled(x.when) ? ` (${x.when})` : ''}: ${x.description}`).join(' | ')}`,
    ['events', 'fiesta', 'pista', 'celebration', 'kaganapan', 'selebrasyon', 'festival', 'activities', 'kailan', 'when']);
} else missing.push('events');

const more = (profile.moreFaqs || []).filter((x) => filled(x.question) && filled(x.answer));
for (const x of more) add(x.question.trim(), x.answer.trim(), (x.keywords || []).map((k) => String(k).toLowerCase()));

async function main() {
  await connectPg();
  const retired = await FaqEntry.deleteMany({ question: { $in: RETIRED_QUESTIONS } });
  if (retired.deletedCount) console.log(`  removed ${retired.deletedCount} retired answer(s) (population / neighbors)`);
  const last = await FaqEntry.findOne().sort({ sortOrder: -1 }).lean();
  let order = (last && last.sortOrder ? last.sortOrder : 0) + 1;
  let added = 0;
  let refreshed = 0;
  for (const entry of entries) {
    const existing = await FaqEntry.findOne({ question: entry.question });
    if (existing) {
      if (REFRESH && existing.answer !== entry.answer) {
        existing.answer = entry.answer;
        existing.keywords = entry.keywords;
        await existing.save();
        refreshed += 1;
        console.log('  updated:', entry.question.slice(0, 70));
      } else {
        console.log('  skip (already there):', entry.question.slice(0, 70));
      }
      continue;
    }
    await FaqEntry.create({ ...entry, isActive: true, sortOrder: order++ });
    added += 1;
    console.log('  added:', entry.question.slice(0, 70));
  }
  console.log(`\nDone. ${added} added${REFRESH ? `, ${refreshed} updated` : ''}.`);
  if (missing.length) {
    console.log(`\nStill empty in src/config/barangayProfile.js, so SB Assistant cannot answer about: ${missing.join(', ')}.`);
    console.log('Fill them in, restart the backend, and run this script again (add --refresh to update older answers).');
  }
  await pool.end();
  process.exit(0);
}

main().catch(async (err) => {
  console.error('Seeding failed:', err.message || err);
  try { await pool.end(); } catch (_e) { /* ignore */ }
  process.exit(1);
});