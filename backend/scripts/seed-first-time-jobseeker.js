/**
 * First Time Jobseeker is a PURPOSE of the "Barangay Certification" service (like Residency, Good Moral...), not a
 * service of its own. This file holds its wording:
 *   - the application form the resident fills in online (the Personal Information Sheet questions, RA 11261)
 *   - the Certification, the Personal Information Sheet and the Oath of Undertaking as printable forms.
 * seed-barangay-certifications.js imports JOBSEEKER_PURPOSE and JOBSEEKER_EXTRAS from here.
 *
 * Run once after the 074 migration:   node scripts/seed-first-time-jobseeker.js
 * It moves First Time Jobseeker under Barangay Certification and archives the old stand-alone
 * "First Time Jobseeker Certification" service, if there is one. Past requests keep their record.
 *
 * Placeholders like {{FULL_NAME}} are filled by the Document Generator from the resident's answers; DAY, MONTH, YEAR,
 * DATE_ISSUED, VALID_UNTIL, SIGNATORY_NAME, SIGNATORY_TITLE, SECRETARY_NAME, BARANGAY_NAME, MUNICIPALITY and PROVINCE
 * come from the date of issue and from Portal Configuration (so no official's name is written into the forms).
 */
require('dotenv').config();
const { connectPg, pool } = require('../src/config/pgClient');
const { ServiceCatalog } = require('../src/models/ServiceCatalog');

const SERVICE_NAME = 'First Time Jobseeker Certification';

// The questions of the Personal Information Sheet. `key` is also the {{PLACEHOLDER}} used in the printable forms.
const FORM_FIELDS = [
  { key: 'FULL_NAME', label: 'Name', type: 'text', required: true, hint: 'Complete name, as it should appear on the certificate.' },
  { key: 'DATE_OF_BIRTH', label: 'Birthdate', type: 'date', required: true },
  { key: 'AGE', label: 'Age', type: 'number', required: true, min: 0, max: 120 },
  { key: 'ADDRESS', label: 'Complete address', type: 'text', required: true },
  { key: 'YEARS_OF_RESIDENCY', label: 'Years of residency in the given address', type: 'number', required: true, min: 0, max: 120, hint: 'Whole years. Put 0 if you have lived there for less than a year.' },
  { key: 'MONTHS_OF_RESIDENCY', label: 'Months of residency (in addition to the years)', type: 'number', required: true, min: 0, max: 11, hint: 'From 0 to 11.' },
  { key: 'CONTACT_NUMBER', label: 'Contact number (if any)', type: 'text', required: true, hint: 'Type N/A if you have none.' },
  { key: 'GENDER', label: 'Sex/Gender', type: 'choice', required: true, options: ['Male', 'Female'] },
  { key: 'CIVIL_STATUS', label: 'Civil status', type: 'choice', required: true, options: ['Single', 'Married', 'Widowed', 'Separated', 'Cohabiting'] },
  { key: 'EDUCATIONAL_ATTAINMENT', label: 'Educational attainment', type: 'text', required: true, hint: 'For example: Senior High School graduate, College graduate.' },
  { key: 'COURSE', label: 'Course (if applicable)', type: 'text', required: true, hint: 'Type NA if not applicable.' },
  { key: 'JOB_START_BENEFICIARY', label: 'Are you a beneficiary of a Job Start Program under RA No. 10869 (the Job Start Philippines Program)?', type: 'yesno', required: true },
];

// ---- the Certification (main document of the service) ----
const CERTIFICATE_HTML = [
  '<p class="center"><strong><em>(First Time Jobseeker Assistance Act \u2013 RA 11261)</em></strong></p>',
  '<p>This is to certify that <strong>{{FULL_NAME}}</strong> a resident of {{ADDRESS}} Barangay {{BARANGAY_NAME}}, {{MUNICIPALITY}}, {{PROVINCE}} for <u>{{YEARS_OF_RESIDENCY}} years and {{MONTHS_OF_RESIDENCY}} months</u>, is a qualified availee of RA 11261 or the First Time Jobseekers Act of 2019.</p>',
  '<p>I further certify that the holder/bearer was informed of his/her rights, including the duties and responsibilities accorded by RA 11261 through the Oath Undertaking she/he has signed and executed in the presence of our Barangay Official.</p>',
  '<p>Signed this <u>{{DAY}}{{ORDINAL}}</u> day of <u>{{MONTH}}</u>, <u>{{YEAR}}</u>, in the Municipality of {{MUNICIPALITY}}, {{PROVINCE}}.</p>',
  '<p>This certification is valid only {{VALID_UNTIL}}, one (1) year from the issuance.</p>',
  '<table class="sign-table"><tbody>',
  '<tr><td></td><td>Date: {{DATE_ISSUED}}<br>Witnessed by:</td></tr>',
  '<tr><td></td><td><div class="sig-space"></div><strong>{{SECRETARY_NAME}}</strong><br>Barangay Secretary</td></tr>',
  '<tr><td></td><td><div class="sig-space"></div><strong>{{SIGNATORY_NAME}}</strong><br>{{SIGNATORY_TITLE}}</td></tr>',
  '</tbody></table>',
].join('');

// ---- Personal Information Sheet (the applicant signs it in person) ----
const PIS_HTML = [
  '<p class="center"><strong>PERSONAL INFORMATION SHEET<br>APPLICATION FOR BARANGAY CERTIFICATION</strong></p>',
  '<p class="center">(RA 11261, JMC No. 001, series of 2019 &amp; DILG MC No. 2020-)</p>',
  '<table><tbody>',
  '<tr><td>Name</td><td>{{FULL_NAME}}</td></tr>',
  '<tr><td>Birthdate</td><td>{{DATE_OF_BIRTH}}</td></tr>',
  '<tr><td>Age</td><td>{{AGE}}</td></tr>',
  '<tr><td>Complete Address</td><td>{{ADDRESS}}</td></tr>',
  '<tr><td>Years/Months of residency in the given address</td><td>{{YEARS_OF_RESIDENCY}} year(s) and {{MONTHS_OF_RESIDENCY}} month(s)</td></tr>',
  '<tr><td>Contact Number (if any)</td><td>{{CONTACT_NUMBER}}</td></tr>',
  '<tr><td>Sex/Gender</td><td>{{GENDER}}</td></tr>',
  '<tr><td>Civil Status</td><td>{{CIVIL_STATUS}}</td></tr>',
  '<tr><td>Educational Attainment</td><td>{{EDUCATIONAL_ATTAINMENT}}</td></tr>',
  '<tr><td>Course (NA if not applicable)</td><td>{{COURSE}}</td></tr>',
  '</tbody></table>',
  '<p>Question: Are you a beneficiary of a Job Start Program under RA No. 10869, otherwise known as \u201cAn Act Institutionalizing the Nationwide Implementation of the Job Start Philippines Program and Providing Funds Therefor\u201d?</p>',
  '<p class="noindent">(Please check appropriate box)&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;{{YES_BOX}} YES&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;{{NO_BOX}} NO</p>',
  '<p>&nbsp;</p>',
  '<table class="sign-table"><tbody><tr><td></td><td class="sig-cell"><div class="sig-space"></div><div class="sig-line"><em>(Signature of Applicant)</em></div></td></tr></tbody></table>',
].join('');

// ---- Oath of Undertaking (signed in the presence of the barangay officials) ----
const OATH_HTML = [
  '<div class="compact">',
  '<p>I, <u>{{FULL_NAME}}</u>, <u>{{AGE}}</u> years of age, resident of Barangay {{BARANGAY_NAME}}, <u>{{YEARS_OF_RESIDENCY}} years &amp; {{MONTHS_OF_RESIDENCY}} months</u> (years/months), availing the benefits of <strong>Republic Act 11261</strong>, otherwise known as the <strong>First Time Jobseekers Act of 2019</strong>, do hereby declare, agree and undertake to abide and be bound by the following:</p>',
  '<ol>',
  '<li>That this the first time that I will actively look for a job, and therefore requesting that a Barangay Certification be issued in my favor to avail the benefits of the law;</li>',
  '<li>That I am aware that the benefit and privileges/s under the said law shall be valid only for one (1) year from the date that the Barangay Certification is issued;</li>',
  '<li>That I can avail the benefits of the law only once;</li>',
  '<li>That I understand that my personal information shall be included in the Roster/List of First Time Jobseekers and will not be used for any unlawful purpose;</li>',
  '<li>That I will inform and/or report to the Barangay personally, through text or other means, or through my family/relatives once I get employed; and</li>',
  '<li>That I am not a beneficiary of the Job Start Program under R.A No. 10869 and other laws that give similar exemptions for the documents or transactions exempted under R.A No. 11261</li>',
  '<li>That if issued the requested Certification, I will not use the same in any fraud, neither falsify nor help and/or assist in the fabrication of the said certification.</li>',
  '<li>That this undertaking is made solely for the purpose of obtaining a Barangay Certification consistent with the objective of R.A No. 11261 and not for any other purpose.</li>',
  '<li>That I consent to the use of my personal information pursuant to the Data Privacy Act and other applicable laws, rules, and regulations.</li>',
  '</ol>',
  '<p class="noindent">Signed this <u>{{DAY}}{{ORDINAL}}</u> day of <u>{{MONTH}}</u>, <u>{{YEAR}}</u>, in the Municipality of <u>{{MUNICIPALITY}}, {{PROVINCE}}</u>.</p>',
  // signature of the applicant (right), then the two witnesses side by side
  '<table class="sign-table"><tbody>',
  '<tr><td></td><td class="sig-cell"><div class="sig-space"></div><div class="sig-line">First Time Jobseeker</div></td></tr>',
  '<tr><td></td><td>Witnessed by:</td></tr>',
  '<tr><td></td><td><div class="sig-space"></div><strong>{{SIGNATORY_NAME}}</strong><br>{{SIGNATORY_TITLE}}</td></tr>',
  '</tbody></table>',
  '</div>',
].join('');

// Name of the purpose as the resident sees it in the Purpose list of "Barangay Certification".
const PURPOSE_NAME = 'First Time Jobseeker';
const PARENT_SERVICE_NAME = 'Barangay Certification';
const OLD_SERVICE_NAME = 'First Time Jobseeker Certification';   // the earlier, stand-alone service

// The Certification itself: one of the Barangay Certification purposes (own questions + own wording).
const JOBSEEKER_PURPOSE = {
  key: 'first-time-jobseeker',
  name: PURPOSE_NAME,
  title: 'Certification',
  purposeVariant: true,
  hideSignatory: true,
  sealBox: true,
  formFields: FORM_FIELDS,
  html: CERTIFICATE_HTML,
};

// The other printable forms of this purpose. Named "First Time Jobseeker - ..." so staff see them as
// "Print: Personal Information Sheet" / "Print: Oath of Undertaking" next to the Generate button.
const JOBSEEKER_EXTRAS = [
  { key: 'first-time-jobseeker-pis', name: `${PURPOSE_NAME} - Personal Information Sheet`, title: 'First Time Jobseekers', hideSignatory: true, sealBox: true, html: PIS_HTML },
  { key: 'first-time-jobseeker-oath', name: `${PURPOSE_NAME} - Oath of Undertaking`, title: 'Oath of Undertaking', hideSignatory: true, sealBox: true, html: OATH_HTML },
];

module.exports = { PURPOSE_NAME, PARENT_SERVICE_NAME, OLD_SERVICE_NAME, FORM_FIELDS, CERTIFICATE_HTML, JOBSEEKER_PURPOSE, JOBSEEKER_EXTRAS };

async function main() {
  await connectPg();
  // 1) Put the purpose (and its two printable forms) under Barangay Certification.
  const { refreshBarangayCertification } = require('./seed-barangay-certifications');
  await refreshBarangayCertification();
  // 2) Retire the old stand-alone service so it no longer shows in the resident's service list.
  const old = await ServiceCatalog.findOne({ serviceName: OLD_SERVICE_NAME, archivedAt: null }).lean();
  if (old) {
    await ServiceCatalog.updateOne({ _id: old._id }, { $set: { archivedAt: new Date() } });
    console.log(`Archived the old stand-alone "${OLD_SERVICE_NAME}" service.`);
  }
  console.log(`\n"${PURPOSE_NAME}" is now a purpose of "${PARENT_SERVICE_NAME}".`);
  console.log('Next: in Portal Configuration, fill in the Barangay Secretary name (it is printed on the certificate and the oath).');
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