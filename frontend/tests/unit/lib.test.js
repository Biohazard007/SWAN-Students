import assert from 'node:assert/strict'
import { test } from 'node:test'
import { adToBs, age, bsToAd, daysUntil, formatBs, timeAgo } from '../../src/lib/dates.js'
import { pickSection, SECTIONS, toPayload, validate } from '../../src/lib/fields.js'
import { decorate, district, duplicateSponsors, filterStudents, groupSponsors, level, sponsorship, toCsv } from '../../src/lib/students.js'

const student = (o) => ({ id: 1, name: 'Asha', grade: '5', permanentAddress: 'Baglung', sponsorFullName: '', files: { reportCards: 0, agreements: 0 }, ...o })

test('level reads the free-text grades found in the live data', () => {
  const cases = { '10 completed': 'Grades 9 and 10', 'promoted to grade. 7': 'Grades 6 to 8', nursery: 'Early years', UKG: 'Early years', LKG: 'Early years', five: 'Grades 1 to 5', '11(old)': 'Grades 11 and 12', '12 Complete': 'Grades 11 and 12', 'BBS`': 'College', BBAI: 'College', MBBS: 'College', '4Th year': 'College', Bachelors: 'College', Diploma: 'College', 'completed her schooling': 'Not clear', '': 'Not clear' }
  for (const [grade, expected] of Object.entries(cases)) assert.equal(level(grade), expected, grade)
})
test('district reads addresses, forgives one slip, and does not guess', () => {
  const cases = { 'Narayansthan, baglung': 'Baglung', Baglug: 'Baglung', 'Ba.na.pa-14,Kayya,Baglung': 'Baglung', 'Kushma,Parbart': 'Parbat', Sindhupalchowk: 'Sindhupalchok', 'Bharatpur-11 ,Chitwan': 'Chitwan', 'Ramechap-9,Ramechap': 'Ramechhap', unknown: 'Not clear', '': 'Not clear', 'Bara Bazaar, Kaski': 'Kaski' }
  for (const [address, expected] of Object.entries(cases)) assert.equal(district(address), expected, address)
})
test('dates convert both ways and reject impossible ones', () => {
  assert.equal(bsToAd('2081-01-01'), '2024-04-13')
  assert.equal(adToBs('2024-04-13'), '2081-01-01')
  for (const bad of ['2063-34-13', '2080-13-01', '2081-01-32', '2066/', '', null, '9999-01-01']) assert.equal(bsToAd(bad), null)
  assert.equal(formatBs('2069-07-15'), '15 Kartik 2069')
})
test('age changes on the birthday, not before', () => {
  assert.equal(age('2010-06-15', '2026-06-14'), 15)
  assert.equal(age('2010-06-15', '2026-06-15'), 16)
  assert.equal(age(null), null)
  assert.equal(age('2030-01-01', '2026-01-01'), null)
})
test('time ago covers each range', () => {
  const now = Date.parse('2026-06-10T12:00:00Z')
  const ago = (m) => timeAgo(new Date(now - m * 6e4), now)
  assert.deepEqual([ago(0), ago(5), ago(60), ago(1500), ago(3000)], ['just now', '5 min ago', '1 h ago', 'yesterday', '2 days ago'])
})
test('sponsorship status turns at the right days', () => {
  const on = (offset) => { const d = new Date(); d.setDate(d.getDate() + offset); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
  const status = (offset) => sponsorship({ sponsorFullName: 'X', sponsorEndDate: on(offset) }).key
  assert.deepEqual([-1, 0, 60, 61].map(status), ['ended', 'ending', 'ending', 'active'])
  assert.equal(sponsorship({ sponsorFullName: 'X', sponsorEndDate: on(1) }).label, 'Ends in 1 day')
  assert.equal(sponsorship({ sponsorFullName: '  ', sponsorEndDate: null }).key, 'none')
  assert.equal(daysUntil(on(3)), 3)
})
test('sponsors group by meaning, and near spellings are suggested, not merged', () => {
  const groups = groupSponsors(['SWAN Germany', 'SWAN germany', 'SWAN Geramy', 'SWAN Nepal', 'Mr. Dirk Kuchel', 'Dirk Kuchel', 'Mr. Druk Kuchel', 'Inner Wheel 90', 'Inner Wheel 91', ''].map((sponsorFullName, id) => decorate(student({ id, sponsorFullName }))))
  assert.equal(groups.find((g) => g.name === 'SWAN Germany').count, 2)
  const found = duplicateSponsors(groups).map((d) => d.spellings.sort())
  assert.deepEqual(found, [['SWAN Geramy', 'SWAN Germany', 'SWAN germany'], ['Dirk Kuchel', 'Mr. Dirk Kuchel', 'Mr. Druk Kuchel']])
})
test('filters combine', () => {
  const list = [student({ id: 1, name: 'Asha Rai', sex: 'Female' }), student({ id: 2, name: 'Asha Lama', grade: '9', sex: 'Female' }), student({ id: 3, name: 'Hari', fatherName: 'Asha', sex: 'Male', birthDate: '2010-01-01' })].map(decorate)
  const ids = (f) => filterStudents(list, f).map((s) => s.id)
  assert.deepEqual(ids({}), [1, 2, 3])
  assert.deepEqual(ids({ q: 'ASHA rai' }), [1])
  assert.deepEqual(ids({ q: 'asha', level: 'Grades 1 to 5' }), [1, 3])
  assert.deepEqual(ids({ missing: 'birth', sex: 'Female' }), [1, 2])
  assert.deepEqual(ids({ q: '.*(' }), [])
})
test('CSV survives quotes and commas, and disarms formulas', () => {
  const csv = toCsv([{ a: '=HYPERLINK("http://x")' }, { a: 'x, "y"\nz' }, { a: null }, { a: 'आशा' }], [{ label: 'A', value: (r) => r.a }])
  assert.equal(csv, '\ufeffA\r\n"\'=HYPERLINK(""http://x"")"\r\n"x, ""y""\nz"\r\n\r\nआशा')
})
test('form validation and payload', () => {
  const [personal, sponsor] = ['personal', 'sponsor'].map((k) => SECTIONS.find((s) => s.key === k))
  assert.deepEqual(Object.keys(validate(personal, pickSection(personal))), ['name', 'sex'])
  assert.ok(validate(personal, { name: 'A', sex: 'Male', birthDateBs: '2069-13-01' }).birthDateBs)
  assert.ok(validate(sponsor, { sponsorAmount: '-5' }).sponsorAmount)
  assert.ok(validate(sponsor, { sponsorAmount: '10 000' }).sponsorAmount)
  assert.ok(validate(sponsor, { sponsorStartDate: '2026-02-01', sponsorEndDate: '2026-01-01' }).sponsorEndDate)
  assert.equal(toPayload(sponsor, { sponsorAmount: '' }).sponsorAmount, 0)
})
