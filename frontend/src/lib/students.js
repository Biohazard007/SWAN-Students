import { age, daysUntil } from './dates.js'

export const ENDING_SOON_DAYS = 60

export const LEVELS = ['Early years', 'Grades 1 to 5', 'Grades 6 to 8', 'Grades 9 and 10', 'Grades 11 and 12', 'College', 'Not clear']
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']

/** Grade is free text ("promoted to grade. 7", "UKG", "BBS`"), so group it into levels. */
export function level (grade) {
  const text = (grade || '').toLowerCase()
  if (/nursery|kg|kinder|play ?group/.test(text)) return LEVELS[0]
  if (/bachelor|master|diploma|bb[as]|bsc|mbbs|b\.?ed|year/.test(text)) return LEVELS[5]
  const digits = /\d+/.exec(text)
  const n = digits ? +digits[0] : WORDS.findIndex((w) => new RegExp(`\\b${w}\\b`).test(text))
  if (n < 1 || n > 12) return LEVELS[6]
  return n <= 5 ? LEVELS[1] : n <= 8 ? LEVELS[2] : n <= 10 ? LEVELS[3] : LEVELS[4]
}

const DISTRICTS = ['Achham', 'Arghakhanchi', 'Baglung', 'Baitadi', 'Bajhang', 'Bajura', 'Banke', 'Bara', 'Bardiya', 'Bhaktapur', 'Bhojpur', 'Chitwan', 'Dadeldhura', 'Dailekh', 'Dang', 'Darchula', 'Dhading', 'Dhankuta', 'Dhanusha', 'Dolakha', 'Dolpa', 'Doti', 'Gorkha', 'Gulmi', 'Humla', 'Ilam', 'Jajarkot', 'Jhapa', 'Jumla', 'Kailali', 'Kalikot', 'Kanchanpur', 'Kapilvastu', 'Kaski', 'Kathmandu', 'Kavrepalanchok', 'Khotang', 'Lalitpur', 'Lamjung', 'Mahottari', 'Makwanpur', 'Manang', 'Morang', 'Mugu', 'Mustang', 'Myagdi', 'Nawalparasi', 'Nuwakot', 'Okhaldhunga', 'Palpa', 'Panchthar', 'Parbat', 'Parsa', 'Pyuthan', 'Ramechhap', 'Rasuwa', 'Rautahat', 'Rolpa', 'Rukum', 'Rupandehi', 'Salyan', 'Sankhuwasabha', 'Saptari', 'Sarlahi', 'Sindhuli', 'Sindhupalchok', 'Siraha', 'Solukhumbu', 'Sunsari', 'Surkhet', 'Syangja', 'Tanahun', 'Taplejung', 'Terhathum', 'Udayapur']
export const UNKNOWN_DISTRICT = 'Not clear'

export function editDistance (a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length]
}

/** Finds the district named in a free-text address, allowing one slip in long names ("Baglug"). */
export function district (address) {
  const words = (address || '').toLowerCase().split(/[^a-z]+/).filter(Boolean)
  // The district usually comes last.
  for (const word of [...words].reverse()) {
    const exact = DISTRICTS.find((d) => d.toLowerCase() === word)
    if (exact) return exact
  }
  for (const word of [...words].reverse()) {
    const close = word.length > 5 && DISTRICTS.find((d) => d.length > 5 && editDistance(d.toLowerCase(), word) === 1)
    if (close) return close
  }
  return UNKNOWN_DISTRICT
}

export function sponsorship ({ sponsorFullName, sponsorEndDate }) {
  if (!(sponsorFullName || '').trim()) return { key: 'none', label: 'No sponsor' }
  const days = daysUntil(sponsorEndDate)
  if (days === null) return { key: 'active', label: 'Sponsored' }
  if (days < 0) return { key: 'ended', label: 'Ended' }
  if (days <= ENDING_SOON_DAYS) return { key: 'ending', label: days === 0 ? 'Ends today' : `Ends in ${days} day${days === 1 ? '' : 's'}` }
  return { key: 'active', label: 'Sponsored' }
}

/** What a complete record holds. Works for list rows and full records. */
export const CHECKS = [
  { key: 'birth', label: 'Date of birth', missing: 'have no date of birth', done: (s) => !!s.birthDate },
  { key: 'photo', label: 'Profile photo', missing: 'have no profile photo', done: (s) => !!s.profilePic },
  { key: 'certificate', label: 'Birth certificate', missing: 'have no birth certificate', done: (s) => s.hasBirthCertificate ?? !!s.birthCertificate },
  { key: 'report', label: 'Report card', missing: 'have no report card', done: (s) => (s.files ? s.files.reportCards : s.reportCards?.length) > 0 },
  { key: 'agreement', label: 'Sponsorship document', missing: 'have no sponsorship document', done: (s) => (s.files ? s.files.agreements : s.sponsors?.length) > 0 },
]

export function decorate (student) {
  return {
    ...student,
    name: student.name.trim(),
    age: age(student.birthDate),
    level: level(student.grade),
    district: district(student.permanentAddress),
    sponsorship: sponsorship(student),
    missing: CHECKS.filter((c) => !c.done(student)).map((c) => c.key),
  }
}

export const VIEWS = [
  { key: 'all', label: 'All', test: () => true },
  { key: 'sponsored', label: 'Sponsored', test: (s) => s.sponsorship.key === 'active' || s.sponsorship.key === 'ending' },
  { key: 'unsponsored', label: 'No sponsor', test: (s) => s.sponsorship.key === 'none' },
  { key: 'ending', label: 'Ending soon', test: (s) => s.sponsorship.key === 'ending' },
  { key: 'ended', label: 'Sponsorship ended', test: (s) => s.sponsorship.key === 'ended' },
]

export function filterStudents (students, { q, view, level, district, sponsor, sex, missing }) {
  const words = (q || '').toLowerCase().split(/\s+/).filter(Boolean)
  const test = (VIEWS.find((v) => v.key === view) || VIEWS[0]).test
  return students.filter((s) => {
    if (!test(s)) return false
    if (level && s.level !== level) return false
    if (district && s.district !== district) return false
    if (sex && s.sex !== sex) return false
    if (missing && !s.missing.includes(missing)) return false
    if (sponsor && sponsorKey(s.sponsorFullName) !== sponsor) return false
    if (!words.length) return true
    const text = [s.id, s.name, s.school, s.permanentAddress, s.fatherName, s.motherName, s.sponsorFullName].join(' ').toLowerCase()
    return words.every((w) => text.includes(w))
  })
}

export function countBy (items, key) {
  const counts = new Map()
  for (const item of items) counts.set(item[key], (counts.get(item[key]) || 0) + 1)
  return counts
}

/** Spellings that differ only in case, spacing, punctuation or title are one sponsor. */
export function sponsorKey (name) {
  return (name || '').toLowerCase().replace(/\b(mr|mrs|ms|miss|dr)\b\.?/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

const capitals = (name) => (name.match(/\b\p{Lu}/gu) || []).length

export function groupSponsors (students) {
  const groups = new Map()
  for (const s of students) {
    const key = sponsorKey(s.sponsorFullName)
    if (!key) continue
    if (!groups.has(key)) groups.set(key, { key, students: [], spellings: new Map() })
    const group = groups.get(key)
    group.students.push(s)
    group.spellings.set(s.sponsorFullName, (group.spellings.get(s.sponsorFullName) || 0) + 1)
  }
  return [...groups.values()].map((g) => {
    const spellings = [...g.spellings].sort((a, b) => b[1] - a[1] || capitals(b[0]) - capitals(a[0])).map(([name]) => name)
    return {
      ...g,
      spellings,
      name: spellings[0].trim(),
      count: g.students.length,
      email: g.students.map((s) => s.sponsorEmail).find(Boolean) || '',
      whatsapp: g.students.map((s) => s.sponsorWhatsapp).find(Boolean) || '',
      nextEnd: g.students.map((s) => s.sponsorEndDate).filter((d) => daysUntil(d) >= 0 && d).sort()[0] || null,
    }
  })
}

/** Sponsors that are probably the same person: several spellings, or a letter or two apart. */
export function duplicateSponsors (groups) {
  const found = []
  const used = new Set()
  for (const a of groups) {
    if (used.has(a.key)) continue
    const same = groups.filter((b) => b !== a && !used.has(b.key) && similar(a.key, b.key))
    if (same.length || a.spellings.length > 1) {
      const all = [a, ...same].sort((x, y) => y.count - x.count)
      all.forEach((g) => used.add(g.key))
      found.push({ key: a.key, groups: all, spellings: all.flatMap((g) => g.spellings), count: all.reduce((n, g) => n + g.count, 0) })
    }
  }
  return found
}

function similar (a, b) {
  // Different numbers are different sponsors ("District 90", "District 91").
  if (a.replace(/\D/g, '') !== b.replace(/\D/g, '')) return false
  const length = Math.min(a.length, b.length)
  if (length < 7 || Math.abs(a.length - b.length) > 2) return false
  return editDistance(a, b) <= (length < 10 ? 1 : 2)
}

export function toCsv (rows, columns) {
  const cell = (value) => {
    let text = value == null ? '' : String(value)
    // A leading = + - @ would run as a formula when the file opens in Excel.
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  return '\ufeff' + [columns.map((c) => c.label), ...rows.map((r) => columns.map((c) => c.value(r)))].map((row) => row.map(cell).join(',')).join('\r\n')
}
