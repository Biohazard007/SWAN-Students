// Runs in the Vercel build of the public demo: makes the tables and invented data once, then leaves them alone.
const { readFileSync } = require('fs');
const { join } = require('path');
const mysql = require('mysql2/promise');
const { fill } = require('./demo-seed');

async function main() {
  const { TIDB_HOST: host, TIDB_PORT: port, TIDB_USER: user, TIDB_PASSWORD: password, TIDB_DATABASE: database, DEMO_PASSWORD, DEMO_DB_TLS } = process.env;
  if (!host) return console.log('No TiDB database is connected to this project yet, so there is nothing to set up.');
  if (!DEMO_PASSWORD) throw new Error('Set DEMO_PASSWORD first. The demo is public, so it must not use the default.');
  const db = await mysql.createConnection({ host, port, user, password, database, multipleStatements: true, ssl: DEMO_DB_TLS === 'off' ? undefined : { minVersion: 'TLSv1.2' } });
  const [tables] = await db.query("SHOW TABLES LIKE 'student'");
  if (tables.length) console.log('The demo tables are already there. Nothing changed.');
  else {
    await db.query(readFileSync(join(__dirname, 'schema.sql'), 'utf8'));
    await fill(db);
  }
  await db.end();
}
main().catch((error) => { console.error(error.message); process.exit(1); });
