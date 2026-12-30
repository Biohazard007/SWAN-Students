import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { existsSync, mkdtempSync, readdirSync, readFileSync } from 'fs';
import { createConnection } from 'mysql2/promise';
import { tmpdir } from 'os';
import { join } from 'path';
import * as request from 'supertest';
import { Readable } from 'stream';

// Stands in for Vercel Blob, used only when a store is connected.
const blobs = new Map<string, Buffer>();
jest.mock('@vercel/blob', () => ({
  put: async (key: string, stream: any) => { const parts = []; for await (const c of stream) parts.push(c); blobs.set(key, Buffer.concat(parts)); },
  get: async (key: string) => (blobs.has(key) ? { statusCode: 200, stream: Readable.toWeb(Readable.from([blobs.get(key)])) } : null),
  del: async (key: string) => void blobs.delete(key),
}));

/**
 * Runs the whole API against a real MariaDB database, which is DROPPED and rebuilt each run.
 * Set TEST_DB_HOST, TEST_DB_USER and TEST_DB_PASS. The name is fixed so it can never be the live one.
 */
const DB = { host: process.env.TEST_DB_HOST || '127.0.0.1', user: process.env.TEST_DB_USER || 'swan', password: process.env.TEST_DB_PASS || 'localdev' };
const NAME = 'swan_api_test';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const PASSWORD = 'correct-horse-1';

let app: NestExpressApplication;
let db: any;
const tokens: Record<string, string> = {};
const NEW = { name: 'Asha Test', sex: 'Female', school: 'Test School', grade: '5', permanentAddress: 'Baglung-4' };

const as = (who: string) => {
  const call = (method: string) => (url: string) => {
    const r = (request(app.getHttpServer()) as any)[method](url);
    return who ? r.set('Authorization', `Bearer ${tokens[who]}`) : r;
  };
  return { get: call('get'), post: call('post'), patch: call('patch'), put: call('put'), del: call('delete') };
};
const createStudent = async (extra = {}) => (await as('editor').post('/students/create').send({ ...NEW, ...extra }).expect(201)).body.data;
const detail = async (id: number, who = 'admin') => (await as(who).get(`/students/${id}`).expect(200)).body.data;
const signIn = (username: string, password = PASSWORD) => as('').post('/admins/sign-in').send({ username, password });

beforeAll(async () => {
  const setup = await createConnection({ ...DB, multipleStatements: true });
  await setup.query(`DROP DATABASE IF EXISTS ${NAME}; CREATE DATABASE ${NAME}; USE ${NAME}; ${readFileSync('database/schema.sql', 'utf8')}`);
  db = setup;
  Object.assign(process.env, { DB_HOST: DB.host, DB_USER: DB.user, DB_PASS: DB.password, DB_NAME: NAME, DB_SYNC: 'false', JWT_SECRET: 'x'.repeat(40), JWT_EXPIRY: '1h', ADMIN_CREATE_SECRET: 'bootstrap', CORS_ORIGINS: 'https://app.test', TRUST_PROXY: '1' });
  process.chdir(mkdtempSync(join(tmpdir(), 'swan-files-')));
  const { AppModule } = await import('../src/app.module');
  const { configure } = await import('../src/configure');
  app = (await Test.createTestingModule({ imports: [AppModule] }).compile()).createNestApplication<NestExpressApplication>();
  configure(app);
  await app.init();

  const person = (username: string) => ({ username, password: PASSWORD, name: username });
  await as('').post('/admins/create').send({ ...person('admin'), secretKey: 'bootstrap' }).expect(201);
  tokens.admin = (await signIn('admin').expect(200)).body.accessToken;
  for (const role of ['editor', 'viewer']) {
    await as('admin').post('/admins').send({ ...person(role), role }).expect(201);
    tokens[role] = (await signIn(role).expect(200)).body.accessToken;
  }
});
afterAll(async () => {
  await app?.close();
  await db?.end();
});

describe('access', () => {
  it('closes every route except health and sign-in to strangers', async () => {
    await as('').get('/health').expect(200);
    for (const url of ['/students', '/students/1', '/admins', '/admins/own-detail', '/audit-logs', '/photos/image/a.png', '/report-cards/image/a.png', '/sponsor/image/a.png', '/students/profile-pic/a.png', '/students/birth-certificate/a.png']) {
      await as('').get(url).expect(401);
    }
    await as('').post('/students/create').send(NEW).expect(401);
    await as('').del('/students/1').expect(401);
  });

  it('rejects a token signed by someone else or with no algorithm', async () => {
    const body = (o: any) => Buffer.from(JSON.stringify(o)).toString('base64url');
    tokens.forged = `${body({ alg: 'none', typ: 'JWT' })}.${body({ username: 'admin', v: 0 })}.`;
    await as('forged').get('/students').expect(401);
  });

  it('gives the same answer for a wrong password and an unknown username', async () => {
    const wrong = await signIn('admin', 'nope').set('X-Forwarded-For', '10.0.0.2').expect(401);
    const unknown = await signIn('ghost', 'nope').set('X-Forwarded-For', '10.0.0.2').expect(401);
    expect(wrong.body.message).toBe(unknown.body.message);
    await as('').post('/admins/sign-in').set('X-Forwarded-For', '10.0.0.2').send({ password: PASSWORD }).expect(400);
    await as('').post('/admins/sign-in').set('X-Forwarded-For', '10.0.0.2').send({ username: { $ne: '' }, password: PASSWORD }).expect(400);
  });

  it('blocks password guessing after ten tries a minute, per visitor', async () => {
    const codes = [];
    for (let i = 0; i < 12; i++) codes.push((await signIn('admin', 'guess').set('X-Forwarded-For', '10.0.0.9')).status);
    expect(codes.slice(0, 10)).toEqual(Array(10).fill(401));
    expect(codes.slice(10)).toEqual([429, 429]);
    await signIn('admin').set('X-Forwarded-For', '10.0.0.10').expect(200);
  });

  it('needs the exact secret to create the first account', async () => {
    const dto = { username: 'intruder', password: PASSWORD, name: 'x' };
    await as('').post('/admins/create').send({ ...dto, secretKey: 'guess' }).expect(400);
    await as('').post('/admins/create').send({ ...dto, secretKey: '' }).expect(400);
  });

  it('lets viewers read and nothing else', async () => {
    const { id } = await createStudent();
    await as('viewer').get('/students').expect(200);
    await as('viewer').post('/students/create').send(NEW).expect(403);
    await as('viewer').patch(`/students/${id}`).send({ grade: '6' }).expect(403);
    await as('viewer').del(`/students/${id}`).expect(403);
    await as('viewer').post(`/students/${id}/restore`).expect(403);
    await as('viewer').post('/students/merge-sponsors').send({ from: ['a'], to: 'b' }).expect(403);
    await as('viewer').post('/photos/create').field('studentId', id).attach('file', PNG, 'a.png').expect(403);
    await as('viewer').get('/admins').expect(403);
    await as('editor').get('/admins').expect(403);
    await as('editor').post('/admins').send({ username: 'sneaky', password: PASSWORD, name: 'x', role: 'admin' }).expect(403);
  });

  it('hides caste and health details from viewers, and from the list for everyone', async () => {
    const { id } = await createStudent({ disability: 'Private health note', caste: 'Private caste' });
    expect(await detail(id, 'editor')).toMatchObject({ disability: 'Private health note', caste: 'Private caste', restricted: false });
    expect(await detail(id, 'viewer')).toMatchObject({ disability: null, caste: null, restricted: true });
    expect((await as('admin').get('/students')).text).not.toContain('Private');
  });

  it('only answers browsers on the allowed site, with security headers', async () => {
    const good = await as('').get('/health').set('Origin', 'https://app.test');
    expect(good.headers['access-control-allow-origin']).toBe('https://app.test');
    expect(good.headers['x-content-type-options']).toBe('nosniff');
    expect(good.headers['x-powered-by']).toBeUndefined();
    expect((await as('').get('/health').set('Origin', 'https://evil.test')).headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('students', () => {
  it('creates with only the required fields', async () => {
    const { id } = await createStudent({ name: '  Asha Test  ' });
    expect(await detail(id)).toMatchObject({ name: 'Asha Test', birthDate: null, sponsorFullName: '', isDeleted: false, reportCards: [], gallery: [], sponsors: [] });
  });

  it.each([
    [{ name: '   ' }, 'Name is required'],
    [{ sex: 'x' }, 'Choose a gender'],
    [{ birthDate: '2024-02-30' }, 'valid date of birth'],
    [{ birthDate: '2069-01-01' }, 'in the future'],
    [{ birthDateBs: '2063-34-13' }, 'BS date of birth'],
    [{ noOfSiblings: -1 }, 'negative'],
    [{ sponsorEmail: 'Heike <heike@example.com>' }, 'only the email'],
    [{ sponsorAmount: 'lots' }, 'must be a number'],
    [{ sponsorStartDate: '2024-05-01', sponsorEndDate: '2024-04-01' }, 'ends before it starts'],
    [{ school: 'x'.repeat(256) }, 'shorter than or equal to 255'],
  ])('refuses %j', async (bad, message) => {
    const { body } = await as('editor').post('/students/create').send({ ...NEW, ...bad }).expect(400);
    expect([body.message].flat().join()).toContain(message);
  });

  it('keeps the BS and AD birth dates in step', async () => {
    const { id } = await createStudent({ birthDateBs: '2063-04-23' });
    expect(await detail(id)).toMatchObject({ birthDate: '2006-08-08', birthDateBs: '2063-04-23' });
    await as('editor').patch(`/students/${id}`).send({ birthDate: '2010-01-01' }).expect(200);
    expect(await detail(id)).toMatchObject({ birthDate: '2010-01-01', birthDateBs: '2066-09-17' });
    await as('editor').patch(`/students/${id}`).send({ birthDate: '', birthDateBs: '' }).expect(200);
    expect(await detail(id)).toMatchObject({ birthDate: null, birthDateBs: null });
  });

  it('changes only the fields sent, and ignores ones it does not own', async () => {
    const { id } = await createStudent({ fatherName: 'Hari' });
    await as('editor').patch(`/students/${id}`).send({ grade: '6', isDeleted: true, id: 9999, profilePicture: '../../.env' }).expect(200);
    expect(await detail(id)).toMatchObject({ id, grade: '6', fatherName: 'Hari', isDeleted: false, profilePic: null });
  });

  it('stores Devanagari, accents and quotes exactly', async () => {
    const name = `आशा "O'Brien" Müller; DROP TABLE student;--`;
    expect((await detail((await createStudent({ name })).id)).name).toBe(name);
  });

  it('archives and restores without losing anything', async () => {
    const { id } = await createStudent();
    const ids = async (q = '') => (await as('admin').get(`/students${q}`)).body.data.map((s) => s.id);
    await as('editor').del(`/students/${id}`).expect(200);
    expect(await ids()).not.toContain(id);
    expect(await ids('?archived=true')).toContain(id);
    await as('editor').patch(`/students/${id}`).send({ grade: '6' }).expect(400);
    await as('editor').post(`/students/${id}/restore`).expect(201);
    expect(await ids()).toContain(id);
  });

  it('answers 404 for a missing student and 400 for a malformed id', async () => {
    await as('admin').get('/students/999999').expect(404);
    await as('admin').patch('/students/999999').send({ grade: '1' }).expect(404);
    await as('admin').get('/students/abc').expect(400);
  });

  it('merges sponsor spellings by exact text', async () => {
    const [a, b, c] = [await createStudent({ sponsorFullName: 'Jürgen Kern' }), await createStudent({ sponsorFullName: 'Jurgen Kern' }), await createStudent({ sponsorFullName: 'JURGEN KERN' })];
    const { body } = await as('editor').post('/students/merge-sponsors').send({ from: ['Jurgen Kern', 'JURGEN KERN'], to: 'J. Kern' }).expect(201);
    expect(body.data.students).toBe(2);
    expect((await detail(a.id)).sponsorFullName).toBe('Jürgen Kern');
    expect((await detail(b.id)).sponsorFullName).toBe('J. Kern');
    expect((await detail(c.id)).sponsorFullName).toBe('J. Kern');
    await as('editor').post('/students/merge-sponsors').send({ from: [], to: 'x' }).expect(400);
    await as('editor').post('/students/merge-sponsors').send({ from: ['x'], to: ' ' }).expect(400);
  });
});

describe('files', () => {
  const folder = (name: string) => (existsSync(`files/${name}`) ? readdirSync(`files/${name}`).length : 0);

  it('uploads, serves, edits, replaces and removes a report card', async () => {
    const { id } = await createStudent();
    const card = (await as('editor').post('/report-cards/create').field('studentId', id).field('year', '2081').field('semester', 'Final').attach('file', PNG, 'Report.PNG').expect(201)).body.data;
    expect(card.fileName).toMatch(/^[0-9a-f]{40}\.png$/);
    const file = await as('viewer').get(`/report-cards/image/${card.fileName}`).expect(200);
    expect(file.headers['content-type']).toBe('image/png');
    expect(Buffer.compare(file.body, PNG)).toBe(0);
    await as('editor').patch(`/report-cards/${card.id}`).send({ year: '2082' }).expect(200);
    await as('editor').patch(`/report-cards/${card.id}`).send({ year: 'undefined' }).expect(400);
    await as('editor').put('/report-cards/update-file').field('reportCardId', card.id).attach('file', PNG, 'new.pdf').expect(200);
    expect((await detail(id)).reportCards).toEqual([expect.objectContaining({ year: '2082', fileName: expect.stringMatching(/\.pdf$/) })]);
    await as('editor').del(`/report-cards/${card.id}`).expect(200);
    await as('editor').del(`/report-cards/${card.id}`).expect(404);
    expect((await detail(id)).reportCards).toEqual([]);
  });

  it.each([['photos', 'gallery'], ['sponsor', 'sponsors']])('uploads, captions and removes in %s', async (route, key) => {
    const { id } = await createStudent();
    const item = (await as('editor').post(`/${route}/create`).field('studentId', id).attach('file', PNG, 'a.jpg').expect(201)).body.data;
    expect(item.caption).toBe('');
    await as('viewer').get(`/${route}/image/${item.fileName}`).expect(200);
    await as('editor').patch(`/${route}/${item.id}`).send({ caption: 'School day' }).expect(200);
    expect((await detail(id))[key]).toEqual([expect.objectContaining({ caption: 'School day' })]);
    await as('editor').del(`/${route}/${item.id}`).expect(200);
    expect((await detail(id))[key]).toEqual([]);
  });

  it('sets the profile photo and birth certificate, and counts files in the list', async () => {
    const { id } = await createStudent();
    await as('editor').post('/students/profile-pic').field('studentId', id).attach('file', PNG, 'me.png').expect(201);
    await as('editor').post('/students/birth-certificate').field('studentId', id).attach('file', PNG, 'b.pdf').expect(201);
    await as('editor').post('/photos/create').field('studentId', id).attach('file', PNG, 'a.png').expect(201);
    const row = (await as('admin').get('/students')).body.data.find((s) => s.id === id);
    expect(row).toMatchObject({ hasBirthCertificate: true, files: { photos: 1, reportCards: 0, agreements: 0 } });
    await as('admin').get(`/students/profile-pic/${row.profilePic}`).expect(200);
  });

  it('refuses dangerous, oversized and missing files, and leaves nothing on disk', async () => {
    const { id } = await createStudent();
    const before = folder('photos');
    const post = () => as('editor').post('/photos/create').field('studentId', id);
    await post().attach('file', Buffer.from('<script>alert(1)</script>'), 'x.html').expect(400);
    await post().attach('file', Buffer.from('<svg/>'), 'x.svg').expect(400);
    await post().attach('file', Buffer.from('%PDF'), 'x.pdf').expect(400);
    await post().attach('file', Buffer.alloc(11 * 1024 * 1024), 'big.png').expect(413);
    await post().expect(400);
    await as('editor').post('/photos/create').field('studentId', 999999).attach('file', PNG, 'a.png').expect(404);
    await as('editor').post('/photos/create').field('studentId', 'undefined').attach('file', PNG, 'a.png').expect(400);
    await as('editor').del(`/students/${id}`).expect(200);
    await post().attach('file', PNG, 'a.png').expect(400);
    await new Promise((r) => setTimeout(r, 100));
    expect(folder('photos')).toBe(before);
  });

  it('uses the Blob store when one is connected, and cleans up after a refusal', async () => {
    process.env.BLOB_STORE_ID = 'store_test';
    try {
      const { id } = await createStudent();
      const { fileName } = (await as('editor').post('/photos/create').field('studentId', id).attach('file', PNG, 'a.png').expect(201)).body.data;
      expect([...blobs.keys()]).toEqual([`photos/${fileName}`]);
      const file = await as('viewer').get(`/photos/image/${fileName}`).expect(200);
      expect(file.headers['content-type']).toBe('image/png');
      expect(Buffer.compare(file.body, PNG)).toBe(0);
      await as('').get(`/photos/image/${fileName}`).expect(401);
      await as('admin').get('/photos/image/missing.png').expect(404);
      await as('admin').get('/photos/image/..%2fphotos%2fx.png').expect(404);
      await as('editor').post('/photos/create').field('studentId', 999999).attach('file', PNG, 'a.png').expect(404);
      expect(blobs.size).toBe(1);
    } finally {
      delete process.env.BLOB_STORE_ID;
    }
  });

  it('cannot be talked into serving files outside its folder', async () => {
    for (const path of ['..%2f..%2f.env', '%2e%2e%2f%2e%2e%2fpackage.json', '..%5c..%5c.env', '%2fetc%2fpasswd', 'missing.png']) {
      expect([400, 403, 404]).toContain((await as('admin').get(`/photos/image/${path}`)).status);
    }
  });
});

describe('team', () => {
  const member = async (username: string, role = 'editor') => {
    const { id } = (await as('admin').post('/admins').send({ username, password: PASSWORD, name: username, role }).expect(201)).body.data;
    tokens[username] = (await signIn(username).set('X-Forwarded-For', username).expect(200)).body.accessToken;
    return id;
  };

  it('never returns a password hash', async () => {
    const res = await as('admin').get('/admins').expect(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(3);
    expect(res.text).not.toMatch(/\$2b\$|password/);
  });

  it('refuses duplicate usernames and weak passwords', async () => {
    const dto = { username: 'editor', password: PASSWORD, name: 'x', role: 'editor' };
    expect((await as('admin').post('/admins').send(dto).expect(400)).body.message).toContain('in use');
    await as('admin').post('/admins').send({ ...dto, username: 'other', password: 'short' }).expect(400);
    await as('admin').post('/admins').send({ ...dto, username: 'other', role: 'owner' }).expect(400);
  });

  it('applies a role change at once', async () => {
    const id = await member('mover');
    await as('mover').get('/admins').expect(403);
    await as('admin').patch(`/admins/${id}`).send({ role: 'admin' }).expect(200);
    await as('mover').get('/admins').expect(200);
  });

  it('ends sessions when access is turned off or a password is reset', async () => {
    const id = await member('leaver');
    await as('leaver').get('/students').expect(200);
    await as('admin').patch(`/admins/${id}`).send({ isActive: false }).expect(200);
    await as('leaver').get('/students').expect(401);
    await signIn('leaver').set('X-Forwarded-For', 'leaver').expect(401);
    await as('admin').patch(`/admins/${id}`).send({ isActive: true, newPassword: 'brand-new-pass-1' }).expect(200);
    await as('leaver').get('/students').expect(401);
    await signIn('leaver', 'brand-new-pass-1').set('X-Forwarded-For', 'leaver').expect(200);
  });

  it('stops admins locking themselves out', async () => {
    const { id } = (await as('admin').get('/admins/own-detail')).body.data;
    await as('admin').patch(`/admins/${id}`).send({ role: 'viewer' }).expect(400);
    await as('admin').patch(`/admins/${id}`).send({ isActive: false }).expect(400);
  });

  it('changes a password, viewers included, and signs out other sessions', async () => {
    await member('changer', 'viewer');
    await as('changer').put('/admins/change-password').send({ oldPassword: 'wrong', newPassword: 'another-pass-1' }).expect(400);
    await as('changer').put('/admins/change-password').send({ oldPassword: PASSWORD, newPassword: PASSWORD }).expect(400);
    await as('changer').put('/admins/change-password').send({ oldPassword: PASSWORD, newPassword: 'another-pass-1' }).expect(200);
    await as('changer').get('/students').expect(401);
    await signIn('changer', 'another-pass-1').set('X-Forwarded-For', 'changer').expect(200);
  });
});

describe('activity', () => {
  it('records who changed what, without the content of private fields', async () => {
    const { id } = await createStudent();
    await as('editor').patch(`/students/${id}`).send({ grade: '6', disability: 'Secret condition' }).expect(200);
    await as('editor').patch(`/students/${id}`).send({ grade: '6' }).expect(200); // nothing changed, nothing logged
    const res = await as('admin').get(`/audit-logs?studentId=${id}`).expect(200);
    expect(res.body.data.items.map((i) => i.action)).toEqual(['updated_student', 'created_student']);
    expect(res.body.data.items[0]).toMatchObject({ adminName: 'editor', changes: [{ field: 'grade', from: '5', to: '6' }, { field: 'disability' }] });
    expect(res.text).not.toContain('Secret condition');
  });

  it('shows account events to admins only', async () => {
    const actions = async (who: string) => (await as(who).get('/audit-logs?limit=100').expect(200)).body.data.items.map((i) => i.action);
    expect(await actions('admin')).toContain('signed_in');
    expect(await actions('viewer')).not.toContain('signed_in');
    await as('admin').get('/audit-logs?limit=5000').expect(400);
    await as('admin').get('/audit-logs?page=0').expect(400);
  });
});

describe('Bikram Sambat conversion', () => {
  // Nepali New Year's Day, 1 Baisakh, from published calendars.
  it.each([['2063', '2006-04-14'], ['2069', '2012-04-13'], ['2070', '2013-04-14'], ['2073', '2016-04-13'], ['2080', '2023-04-14'], ['2081', '2024-04-13'], ['2082', '2025-04-14']])('%s BS starts on %s', (year, ad) => {
    const { bsToAd, adToBs } = require('../src/utility/dates');
    expect(bsToAd(`${year}-01-01`)).toBe(ad);
    expect(adToBs(ad)).toBe(`${year}-01-01`);
  });
});

describe('date cleanup script', () => {
  const { plan } = require('../database/clean-dates');
  const row = (r) => ({ id: 1, birthDate: null, birthDateBs: null, sponsorStartDate: null, sponsorEndDate: null, ...r });
  it.each([
    ['BS date in the AD column', { birthDate: '2069-07-15' }, { birthDate: '2012-10-31', birthDateBs: '2069-07-15' }],
    ['slashes and missing zeros', { birthDateBs: '2063/4/23' }, { birthDate: '2006-08-08', birthDateBs: '2063-04-23' }],
    ['a real AD date', { birthDate: '2006-08-08' }, { birthDate: '2006-08-08', birthDateBs: '2063-04-23' }],
    ['an unreadable date', { birthDateBs: '2066/' }, { birthDate: null, birthDateBs: '2066/' }],
    ['a mistyped sponsor year', { sponsorStartDate: '2921-04-01' }, { sponsorStartDate: '2921-04-01' }],
  ])('%s', (_label, input, expected) => expect(plan(row(input)).next).toMatchObject(expected));
});
