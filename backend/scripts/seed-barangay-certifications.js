/**
 * Creates (or updates) the "Barangay Certification" service. The certificate that is printed depends on the purpose
 * the resident chooses, and each purpose has its own questions and its own wording:
 *
 *   Residency, Good Moral, Lost ID, Guardianship, Transfer of Address (Senior Citizen),
 *   Correction of Sex Entry in Birth Certificate, First Time Jobseeker (wording lives in seed-first-time-jobseeker.js)
 *
 * Run once after the 074 migration:   node scripts/seed-barangay-certifications.js
 * Running it again resets these purposes to what is written here (other services are not touched).
 *
 * Placeholders such as {{FULL_NAME}} are filled by the Document Generator from the resident's answers.
 * DAY, ORDINAL, MONTH, YEAR, DATE_ISSUED, BARANGAY_NAME, MUNICIPALITY, PROVINCE, PLACE_SHORT, HE_SHE, HIS_HER...
 * come from the date of issue, Portal Configuration and the sex the resident gave, so no official's name and no place
 * is written into the wording. OR_NUMBER and CTC_NUMBER are typed by the staff when printing.
 */
require('dotenv').config();
const { connectPg, pool } = require('../src/config/pgClient');
const { ServiceCatalog } = require('../src/models/ServiceCatalog');

const { JOBSEEKER_PURPOSE, JOBSEEKER_EXTRAS } = require('./seed-first-time-jobseeker');

const SERVICE_NAME = 'Barangay Certification';

const CIVIL_STATUS = ['Single', 'Married', 'Widowed', 'Separated', 'Cohabiting'];
const SEX = ['Male', 'Female'];

// ---- shared pieces of wording ----
const PLACE = 'Barangay {{BARANGAY_NAME}}, {{MUNICIPALITY}}, {{PROVINCE}}';
const GREETING = '<p>TO WHOM IT MAY CONCERN:</p>';
const ISSUED = `<p>Issued this {{DAY}}{{ORDINAL}} day of {{MONTH}}, {{YEAR}} at ${PLACE}.</p>`;

/** Footer lines at the bottom left of the page (OR No., CTC No., Issued at / on, validity note). */
function footer({ ctc = false, validity = false } = {}) {
  return [
    '<div>OR No.: {{OR_NUMBER}}</div>',
    ctc ? '<div>CTC No.: {{CTC_NUMBER}}</div>' : '',
    '<div>Issued at: {{PLACE_SHORT}}</div>',
    '<div>Issued on: {{DATE_ISSUED}}</div>',
    validity ? '<div>Note: This is valid (3) months only after date of issuance</div>' : '',
  ].join('');
}

const VARIANTS = [
  {
    key: 'residency',
    name: 'Residency',
    title: 'Certificate of Residency',
    formFields: [
      { key: 'FULL_NAME', label: 'Full name', type: 'text', required: true },
      { key: 'GENDER', label: 'Sex', type: 'choice', required: true, options: SEX },
      { key: 'CIVIL_STATUS', label: 'Civil status', type: 'choice', required: true, options: CIVIL_STATUS },
      { key: 'DATE_OF_BIRTH', label: 'Birthdate', type: 'date', required: true },
      { key: 'ADDRESS', label: 'Address in the barangay (house no. / street or purok)', type: 'text', required: true },
      { key: 'RESIDING_SINCE', label: 'Residing there since (year)', type: 'number', required: true, min: 1900, max: 2100, hint: 'For example: 1995' },
    ],
    footerHtml: footer({ ctc: true, validity: true }),
    html: [
      GREETING,
      '<p>This is to certify that <strong>{{FULL_NAME}}</strong> of legal age, {{CIVIL_STATUS}}, Filipino citizen and was born on {{DATE_OF_BIRTH}} is a <strong>PERMANENT RESIDENT</strong> of this Barangay.</p>',
      `<p>Based on the records of this office, {{HE_SHE}} has been residing at {{ADDRESS}}, ${PLACE} since year <strong>{{RESIDING_SINCE}}</strong>.</p>`,
      '<p>This <strong>CERTIFICATION</strong> is being issued upon the request of the above-named person for any legal purposes it may serve.</p>',
      ISSUED,
    ].join(''),
  },
  {
    key: 'good-moral',
    name: 'Good Moral',
    title: 'Certificate of Good Moral',
    formFields: [
      { key: 'FULL_NAME', label: 'Full name', type: 'text', required: true },
      { key: 'GENDER', label: 'Sex', type: 'choice', required: true, options: SEX },
      { key: 'CIVIL_STATUS', label: 'Civil status', type: 'choice', required: true, options: CIVIL_STATUS },
      { key: 'ADDRESS', label: 'Address in the barangay (house no. / street or purok)', type: 'text', required: true },
      { key: 'REQUEST_FOR', label: 'What is the certificate for?', type: 'text', required: true, hint: 'For example: Educational Assistance, Scholarship, Employment.' },
    ],
    footerHtml: footer({ ctc: true, validity: true }),
    html: [
      GREETING,
      '<p>This is to certify that <strong>{{FULL_NAME}}</strong> of legal age, {{CIVIL_STATUS}}, Filipino citizen, is a <strong>PERMANENT RESIDENT</strong> of this Barangay.</p>',
      `<p>Based on the records of this office, {{HE_SHE}} has been residing at {{ADDRESS}}, ${PLACE}.</p>`,
      '<p>This is also to certify that the subject person is known to me personally to be a person of good moral standing in the community and a law-abiding citizen. {{HE_SHE_CAP}} has no Pending Case or Derogatory Record in our Office.</p>',
      '<p>This <strong>CERTIFICATION</strong> is being issued upon the request of the above-named person for <strong>{{REQUEST_FOR}}</strong>.</p>',
      ISSUED,
    ].join(''),
  },
  {
    key: 'lost-id',
    name: 'Lost ID',
    title: 'Certification (Lost ID)',
    formFields: [
      { key: 'FULL_NAME', label: 'Full name of the person who lost the ID', type: 'text', required: true },
      { key: 'GENDER', label: 'Sex of that person', type: 'choice', required: true, options: SEX },
      { key: 'ADDRESS', label: 'Address in the barangay (house no. / street or purok)', type: 'text', required: true },
      { key: 'ID_LOST', label: 'Which ID was lost?', type: 'text', required: true, hint: 'For example: OSCA ID, PWD ID, Voter\u2019s ID.' },
      { key: 'WHEN_LOST', label: 'When was it lost?', type: 'text', required: true, hint: 'For example: June 2026.' },
      { key: 'REQUESTER_NAME', label: 'Name of the person requesting the certification', type: 'text', required: true, hint: 'Include Mr./Ms. For example: Ms. Maria Santos.' },
    ],
    footerHtml: footer(),
    html: [
      `<p>This is to certify that <strong>{{FULL_NAME}}</strong>, is a bona fide resident of {{ADDRESS}}, ${PLACE}, had lost {{HIS_HER}} <strong>{{ID_LOST}}</strong> last {{WHEN_LOST}}.</p>`,
      '<p>This certification is issued upon request of <strong>{{REQUESTER_NAME}}</strong> for whatever legal purposes it may serve.</p>',
      ISSUED,
    ].join(''),
  },
  {
    key: 'guardianship',
    name: 'Guardianship',
    title: 'Certificate of Guardianship',
    formFields: [
      { key: 'FULL_NAME', label: 'Full name of the guardian', type: 'text', required: true },
      { key: 'GENDER', label: 'Sex of the guardian', type: 'choice', required: true, options: SEX },
      { key: 'WARD_NAME', label: 'Full name of the person under guardianship', type: 'text', required: true },
      { key: 'REQUEST_FOR', label: 'What is the certification for?', type: 'text', required: true, hint: 'For example: College Educational Assistance / Full Scholarship Application.' },
    ],
    footerHtml: footer(),
    html: [
      `<p>This is to certify that <strong>{{FULL_NAME}}</strong>, of legal age and Filipino citizen and a bona fide resident of ${PLACE}.</p>`,
      '<p>{{HE_SHE_CAP}} is known to me to be a person of good moral character, peace-loving and law-abiding citizen with good social standing in this community.</p>',
      `<p>This further certifies that the above-mentioned name is the guardian of <strong>{{WARD_NAME}}</strong>, a Filipino citizen, a bona fide resident of ${PLACE}.</p>`,
      '<p>This certification is issued upon request for <strong>{{REQUEST_FOR}}</strong>.</p>',
      ISSUED,
    ].join(''),
  },
  {
    key: 'transfer-of-address-senior',
    name: 'Transfer of Address (Senior Citizen)',
    title: 'Barangay Certification',
    formFields: [
      { key: 'FULL_NAME', label: 'Full name of the senior citizen', type: 'text', required: true },
      { key: 'GENDER', label: 'Sex of the senior citizen', type: 'choice', required: true, options: SEX },
      { key: 'SENIOR_ID_NUMBER', label: 'Senior Citizen ID No.', type: 'text', required: true },
      { key: 'NEW_ADDRESS', label: 'New address', type: 'text', required: true, hint: 'Complete address, with municipality and province.' },
      { key: 'TRANSFER_DATE', label: 'Date of transfer (effective date)', type: 'date', required: true },
      { key: 'REQUESTER_NAME', label: 'Name of the person requesting the certification', type: 'text', required: true, hint: 'The senior citizen or the person acting for them.' },
    ],
    footerHtml: footer(),
    html: [
      GREETING,
      `<p>This is to certify that <strong>{{FULL_NAME}}</strong> of legal age, Filipino, and a <strong>Senior Citizen</strong>, with Senior Citizen ID No. <strong>{{SENIOR_ID_NUMBER}}</strong>, was a bona fide resident of <strong>${PLACE}</strong>.</p>`,
      '<p>This further certifies that the above-named senior citizen has <strong>transferred {{HIS_HER}} residence to {{NEW_ADDRESS}}</strong>, effective <strong>{{TRANSFER_DATE}}</strong>, and is no longer residing at the aforementioned previous address.</p>',
      '<p>This certification is being issued upon the request of <strong>{{REQUESTER_NAME}}</strong> for the purpose of updating {{HIS_HER}} records and transferring {{HIS_HER}} Senior Citizen registration/records to the new place of residence, and for whatever legal purpose it may serve.</p>',
      ISSUED,
    ].join(''),
  },
  {
    key: 'correction-of-sex-entry',
    name: 'Correction of Sex Entry in Birth Certificate',
    title: 'Barangay Certification',
    formFields: [
      { key: 'FULL_NAME', label: 'Full name of the child', type: 'text', required: true },
      { key: 'DATE_OF_BIRTH', label: 'Child\u2019s birthdate', type: 'date', required: true },
      { key: 'GENDER', label: 'Child\u2019s correct sex', type: 'choice', required: true, options: SEX },
      { key: 'REQUESTER_NAME', label: 'Name of the person requesting', type: 'text', required: true },
      { key: 'REQUESTER_RELATION', label: 'Relationship to the child', type: 'text', required: true, hint: 'For example: grandmother, legal guardian.' },
    ],
    footerHtml: footer(),
    html: [
      GREETING,
      `<p>This is to certify that <strong>{{FULL_NAME}}</strong> born on <strong>{{DATE_OF_BIRTH}}</strong> is a resident of <strong>${PLACE}</strong>, and is a <strong>{{SEX_UPPER}}</strong> child.</p>`,
      '<p>This is further to certify that the said child is <strong>{{SEX_LOWER}}</strong>, and that the entry <strong>\u201c{{WRONG_SEX_UPPER}}\u201d</strong> appearing under the sex designation in {{HIS_HER}} Birth Certificate is believed to be an <strong>erroneous entry</strong>.</p>',
      '<p>This certification is issued upon the request of the child\u2019s <strong>{{REQUESTER_RELATION}}</strong>, <strong>{{REQUESTER_NAME}}</strong> for the purpose of supporting the <strong>correction of the erroneous sex entry in the child\u2019s Birth Certificate</strong>, and for whatever lawful purpose it may serve.</p>',
      ISSUED,
    ].join(''),
  },
];

// Stored as the service's "extra templates", each flagged as a purpose (so it appears in the resident's Purpose list).
const EXTRA_TEMPLATES = [
  ...VARIANTS.map((v) => ({ ...v, purposeVariant: true, hideSignatory: false, sealBox: true })),
  JOBSEEKER_PURPOSE,
  ...JOBSEEKER_EXTRAS,   // Personal Information Sheet + Oath of Undertaking: printable forms, not purposes
];
const PURPOSE_NAMES = [...VARIANTS.map((v) => v.name), JOBSEEKER_PURPOSE.name];

const SERVICE = {
  serviceName: SERVICE_NAME,
  requiredDocuments: 'Valid ID. Choose the purpose of the certification and fill in the details. Bring your valid ID to the barangay hall to claim it.',
  processingTime: 'Same Day',
  validity: '',
  status: 'Active',
  purposes: PURPOSE_NAMES,   // the list shown under Service Management > Configure
  formFields: [],
  extraTemplates: EXTRA_TEMPLATES,
};

module.exports = { SERVICE_NAME, VARIANTS, EXTRA_TEMPLATES, SERVICE, refreshBarangayCertification };

async function refreshBarangayCertification() {
  const existing = await ServiceCatalog.findOne({ serviceName: SERVICE_NAME, archivedAt: null }).lean();
  if (existing) {
    await ServiceCatalog.updateOne({ _id: existing._id }, { $set: { purposes: SERVICE.purposes, formFields: [], extraTemplates: EXTRA_TEMPLATES, requiredDocuments: SERVICE.requiredDocuments } });
    console.log(`Updated "${SERVICE_NAME}" (${PURPOSE_NAMES.length} purposes refreshed).`);
  } else {
    await ServiceCatalog.create(SERVICE);
    console.log(`Created "${SERVICE_NAME}" with ${PURPOSE_NAMES.length} purposes.`);
  }
}

async function main() {
  await connectPg();
  await refreshBarangayCertification();
  console.log('\nNext: in Portal Configuration, make sure the Barangay Secretary name and the Punong Barangay (signatory) are filled in.');
  await pool.end();
  process.exit(0);
}

if (require.main === module) {
  main().catch(async (err) => {
    console.error('Seeding failed:', err.message || err);
    try { await pool.end(); } catch (_e) { /* ignore */ }
    process.exit(1);
  });
}
