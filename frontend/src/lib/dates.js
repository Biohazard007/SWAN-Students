import NepaliDateModule from 'nepali-date-converter'

// Vite and Node unwrap this CommonJS package differently.
const NepaliDate = NepaliDateModule.default || NepaliDateModule

const BS_MONTHS = ['Baisakh', 'Jestha', 'Ashadh', 'Shrawan', 'Bhadra', 'Ashwin', 'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra']
const pad = (n) => String(n).padStart(2, '0')
const iso = ({ year, month, date }) => `${year}-${pad(month + 1)}-${pad(date)}`

function parts (value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '')
  return m && [+m[1], +m[2], +m[3]]
}

export function today () {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function bsToAd (value) {
  const p = parts(value)
  if (!p) return null
  try {
    const bs = new NepaliDate(p[0], p[1] - 1, p[2])
    // The library rolls impossible dates forward instead of rejecting them.
    if (bs.getYear() !== p[0] || bs.getMonth() !== p[1] - 1 || bs.getDate() !== p[2]) return null
    return iso(bs.getAD())
  } catch { return null }
}

export function adToBs (value) {
  const p = parts(value)
  if (!p) return null
  try { return iso(NepaliDate.fromAD(new Date(p[0], p[1] - 1, p[2])).getBS()) } catch { return null }
}

export function formatAd (value, options = { day: 'numeric', month: 'short', year: 'numeric' }) {
  const p = parts(value)
  return p ? new Date(p[0], p[1] - 1, p[2]).toLocaleDateString('en-GB', options) : ''
}

export function formatBs (value) {
  const p = parts(value)
  return p && BS_MONTHS[p[1] - 1] ? `${p[2]} ${BS_MONTHS[p[1] - 1]} ${p[0]}` : value || ''
}

export function age (birthDate, on = today()) {
  if (!parts(birthDate) || birthDate > on) return null
  return +on.slice(0, 4) - +birthDate.slice(0, 4) - (on.slice(5) < birthDate.slice(5) ? 1 : 0)
}

export function daysUntil (value, from = today()) {
  return parts(value) ? Math.round((Date.parse(value) - Date.parse(from)) / 864e5) : null
}

export function formatDateTime (value) {
  return value ? new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''
}

export function timeAgo (value, now = Date.now()) {
  const minutes = Math.round((now - new Date(value)) / 6e4)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ago`
  if (minutes < 10080) { const d = Math.floor(minutes / 1440); return d === 1 ? 'yesterday' : `${d} days ago` }
  return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
