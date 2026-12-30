// Fixes dates the old form stored in the wrong calendar. Run after upgrade-v2.sql.
//   npm run db:clean-dates             shows what would change
//   npm run db:clean-dates -- --apply  changes it, keeping the originals in student_dates_backup
const mysql = require('mysql2/promise');
require('dotenv').config({ quiet: true });
const { adToBs, bsToAd, isCalendarDate } = require('../dist/utility/dates');

const apply = process.argv.includes('--apply');
const today = new Date().toISOString().slice(0, 10);
const FIELDS = ['birthDate', 'birthDateBs', 'sponsorStartDate', 'sponsorEndDate'];

/** 2063/4/3 and 2063-04-03 are the same date. Anything unreadable comes back unchanged. */
const tidyBs = (value) => {
  const m = /^\s*(\d{4})[-/](\d{1,2})[-/](\d{1,2})\s*$/.exec(value || '');
  return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : value;
};
// No one here was born, or sponsored, decades from now, so a year from 2040 to 2090 is Bikram Sambat.
const looksBs = (value) => value >= '2040' && value < '2091';

function plan(row) {
  const next = { ...row };
  const review = [];
  next.birthDateBs = tidyBs(row.birthDateBs) || null;
  if (looksBs(row.birthDate)) {
    if (!bsToAd(next.birthDateBs)) next.birthDateBs = row.birthDate;
    next.birthDate = null;
  }
  const fromBs = bsToAd(next.birthDateBs);
  if (fromBs) {
    if (next.birthDate && next.birthDate !== fromBs) review.push(`birth dates disagree: AD ${next.birthDate}, BS ${next.birthDateBs}`);
    else next.birthDate = fromBs;
  } else if (next.birthDate) {
    if (next.birthDateBs) review.push(`replaced unreadable BS birth date "${row.birthDateBs}"`);
    next.birthDateBs = adToBs(next.birthDate);
  } else if (next.birthDateBs) review.push(`unreadable BS birth date "${row.birthDateBs}"`);
  if (next.birthDate > today) review.push(`birth date in the future: ${next.birthDate}`);

  for (const field of ['sponsorStartDate', 'sponsorEndDate']) {
    if (looksBs(row[field])) next[field] = bsToAd(row[field]) || row[field];
    if (next[field] && (!isCalendarDate(next[field]) || next[field] >= '2091')) review.push(`${field} looks mistyped: ${next[field]}`);
  }
  return { next, review, changed: FIELDS.filter((f) => (row[f] || null) !== (next[f] || null)) };
}

async function main() {
  const { DB_HOST: host, DB_PORT: port, DB_USER: user, DB_PASS: password, DB_NAME: database } = process.env;
  const db = await mysql.createConnection({ host, port, user, password, database, dateStrings: true });
  const [rows] = await db.query(`SELECT id, ${FIELDS.join(', ')} FROM student ORDER BY id`);
  const plans = rows.map((row) => ({ row, ...plan(row) }));
  const changes = plans.filter((p) => p.changed.length);

  for (const { row, next, changed } of changes) console.log(`#${row.id}  ${changed.map((f) => `${f}: ${row[f] || 'none'} -> ${next[f] || 'none'}`).join('; ')}`);
  console.log('\nNeeds a person to check:');
  for (const { row, review } of plans) for (const note of review) console.log(`#${row.id}  ${note}`);
  console.log(`\n${changes.length} of ${rows.length} students ${apply ? 'updated' : 'would change. Add -- --apply to save.'}`);

  if (apply && changes.length) {
    await db.query(`CREATE TABLE IF NOT EXISTS student_dates_backup AS SELECT id, ${FIELDS.join(', ')}, NOW() AS savedAt FROM student WHERE 0`);
    await db.beginTransaction();
    for (const { row, next } of changes) {
      await db.query('INSERT INTO student_dates_backup SET ?, savedAt = NOW()', row);
      await db.query('UPDATE student SET ? WHERE id = ?', [Object.fromEntries(FIELDS.map((f) => [f, next[f] || null])), row.id]);
    }
    await db.commit();
  }
  await db.end();
}

module.exports = { plan };
if (require.main === module) main().catch((error) => { console.error(error.message); process.exit(1); });
