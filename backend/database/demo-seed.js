// Fills an EMPTY database with invented people, for demos, training and tests.
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
require('dotenv').config({ quiet: true });
const { adToBs } = require('../dist/utility/dates');

const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'demo-password-1';
let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // same data every run
const pick = (list) => list[Math.floor(random() * list.length)];
const day = (offset) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);

const GRADES = ['Nursery', 'UKG', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
const gradeFor = (birthDate) => (birthDate ? GRADES[Math.min(13, Math.max(0, Math.floor((Date.now() - Date.parse(birthDate)) / 31557600000) - 4))] : '6');
const GIRLS = ['Asmita', 'Bipana', 'Chandani', 'Elina', 'Gita', 'Ishika', 'Jharana', 'Kabita', 'Laxmi', 'Manisha', 'Nisha', 'Prativa', 'Rojina', 'Sarina', 'Trisha', 'Yamuna'];
const BOYS = ['Aarav', 'Bikash', 'Dipendra', 'Ganesh', 'Hemant', 'Kiran', 'Milan', 'Nabaraj', 'Prakash', 'Rohit', 'Sagar', 'Tilak', 'Umesh', 'Yubraj'];
const SURNAMES = ['Adhikari', 'Bhattarai', 'Chaudhary', 'Dahal', 'Ghimire', 'Gurung', 'Karki', 'Lama', 'Rai', 'Regmi', 'Tamang', 'Thapa'];
const SCHOOLS = ['Himal Jyoti Secondary School', 'Shree Pragati Basic School', 'Sunrise Community School', 'Shree Machhapuchhre Secondary School', 'Lakeview Academy'];
const PLACES = ['Baglung', 'Parbat', 'Chitwan', 'Sindhupalchowk', 'Udayapur', 'Kathmandu', 'Humla'];
const JOBS = ['Farming', 'Daily wages', 'Driver', 'Housewife', 'Teacher', 'Tailoring', 'Working abroad'];
const SPONSORS = [
  ['Hanna Lindqvist', 'hanna@example.com'], ['Hanna Lindqvst', ''], ['Dr. Jonas Weber', 'jonas.weber@example.org'], ['dr. jonas weber', ''], ['Amelia & Tom Hart', 'harts@example.com'],
  ['Alpine Friends e.V.', 'office@example.net'], ['Alpine Friends e.V.', 'office@example.net'], ['Alpine Friends e.V.', 'office@example.net'], ['Riverside Rotary Club', 'rotary@example.org'], ['Priya Nair', ''], ['', ''],
];

async function fill(db) {
  const [[{ n }]] = await db.query('SELECT (SELECT COUNT(*) FROM student) + (SELECT COUNT(*) FROM admin) AS n');
  if (n) throw new Error('This database already has records. The demo data only goes into an empty one.');

  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  for (const [username, name, role] of [['admin', 'Sunita Demo', 'admin'], ['editor', 'Bimal Demo', 'editor'], ['viewer', 'Clara Demo', 'viewer']]) {
    await db.query('INSERT INTO admin SET ?', { username, name, role, password: hash, email: `${username}@example.org`, phone: '', createdDate: new Date() });
  }

  for (let i = 0; i < 64; i++) {
    const sex = random() > 0.46 ? 'Female' : 'Male';
    const surname = pick(SURNAMES);
    const birthDate = i % 9 === 4 ? null : day(-365 * (5 + Math.floor(random() * 14)) - Math.floor(random() * 364));
    const [sponsorFullName, sponsorEmail] = SPONSORS[i % SPONSORS.length];
    const start = random() > 0.35 ? day(-Math.floor(random() * 900) - 60) : null;
    const end = start && random() > 0.4 ? day(Math.floor(random() * 500) - 60) : null;
    const name = `${pick(sex === 'Female' ? GIRLS : BOYS)} ${surname}`;
    const [{ insertId }] = await db.query('INSERT INTO student SET ?', {
      name, sex, birthDate, birthDateBs: birthDate && adToBs(birthDate), caste: '', permanentAddress: `${pick(PLACES)}-${1 + Math.floor(random() * 14)}`, temporaryAddress: random() > 0.7 ? 'Kathmandu' : '',
      school: pick(SCHOOLS), grade: gradeFor(birthDate), majorSubject: '', disability: i % 16 === 3 ? 'Wears glasses' : '',
      fatherName: `${pick(BOYS)} ${surname}`, motherName: `${pick(GIRLS)} ${surname}`, fatherProfession: pick(JOBS), motherProfession: pick(JOBS), noOfSiblings: Math.floor(random() * 5),
      ownHomeOrLand: pick(['Yes', 'No', 'Rent', '']), familyExpenditure: 0, recommendedBy: pick(['School', 'SWAN staff', 'Municipality']), sponsorFullName, sponsorEmail, sponsorWhatsapp: '',
      sponsorStartDate: start, sponsorEndDate: end, sponsorAmount: sponsorFullName ? pick([8000, 10000, 12000, 15000]) : 0, isDeleted: i % 21 === 20 ? 1 : 0,
    });
    if (i % 8 === 0) await db.query('INSERT INTO audit_log SET ?', { adminName: 'Sunita Demo', action: 'created_student', subject: name, studentId: insertId, createdAt: new Date(Date.now() - (64 - i) * 36e5) });
  }
  console.log('Added 64 invented students and three accounts: admin, editor and viewer.');
}

async function main() {
  const { DB_HOST: host, DB_PORT: port, DB_USER: user, DB_PASS: password, DB_NAME: database } = process.env;
  const db = await mysql.createConnection({ host, port, user, password, database });
  await fill(db);
  await db.end();
}

module.exports = { fill };
if (require.main === module) main().catch((error) => { console.error(error.message); process.exit(1); });
