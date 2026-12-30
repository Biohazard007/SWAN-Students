import { bsToAd, today } from './dates.js'

export const SECTIONS = [
  { key: 'personal', title: 'Personal', fields: [
    { key: 'name', label: 'Full name', required: true, wide: true },
    { key: 'sex', label: 'Gender', type: 'select', options: ['Female', 'Male', 'Other'], required: true },
    { key: 'caste', label: 'Caste', private: true },
    { key: 'birth', type: 'birth' },
  ] },
  { key: 'school', title: 'School', fields: [
    { key: 'school', label: 'School', required: true, wide: true },
    { key: 'grade', label: 'Grade', required: true, hint: 'For example 7, UKG or BBS' },
    { key: 'majorSubject', label: 'Level or subject' },
    { key: 'recommendedBy', label: 'Recommended by' },
  ] },
  { key: 'home', title: 'Address and home', fields: [
    { key: 'permanentAddress', label: 'Permanent address', required: true, wide: true, hint: 'End with the district, for example Narayansthan-4, Baglung' },
    { key: 'temporaryAddress', label: 'Temporary address', wide: true },
    { key: 'ownHomeOrLand', label: 'Own home or land', type: 'select', options: ['Yes', 'No', 'Rent'] },
  ] },
  { key: 'family', title: 'Family', fields: [
    { key: 'fatherName', label: 'Father’s name' },
    { key: 'fatherProfession', label: 'Father’s work' },
    { key: 'motherName', label: 'Mother’s name' },
    { key: 'motherProfession', label: 'Mother’s work' },
    { key: 'noOfSiblings', label: 'Siblings', type: 'number' },
  ] },
  { key: 'health', title: 'Health', private: true, note: 'Private. Viewers cannot see this, and the activity log never records what it says.', fields: [
    { key: 'disability', label: 'Disability or health needs', wide: true, private: true },
  ] },
  { key: 'sponsor', title: 'Sponsorship', fields: [
    { key: 'sponsorFullName', label: 'Sponsor', type: 'sponsor', wide: true },
    { key: 'sponsorEmail', label: 'Sponsor email', inputType: 'email' },
    { key: 'sponsorWhatsapp', label: 'Sponsor WhatsApp', inputType: 'tel' },
    { key: 'sponsorStartDate', label: 'Start date', type: 'date' },
    { key: 'sponsorEndDate', label: 'End date', type: 'date' },
    { key: 'sponsorAmount', label: 'Amount', type: 'number', hint: 'In the currency agreed with the sponsor' },
  ] },
]

const keysOf = (section) => section.fields.flatMap((f) => (f.type === 'birth' ? ['birthDate', 'birthDateBs'] : [f.key]))
const isNumber = (section, key) => section.fields.find((f) => f.key === key)?.type === 'number'

export function pickSection (section, source = {}) {
  return Object.fromEntries(keysOf(section).map((key) => [key, source[key] ?? '']))
}

/** Turns form text into what the API expects. */
export function toPayload (section, model) {
  return Object.fromEntries(keysOf(section).map((key) => [key, isNumber(section, key) ? Number(model[key] || 0) : model[key] ?? '']))
}

export function validate (section, model) {
  const errors = {}
  for (const f of section.fields) {
    const value = String(model[f.key] ?? '').trim()
    if (f.required && !value) errors[f.key] = `${f.label} is required`
    else if (f.type === 'number' && value && !(Number(value) >= 0)) errors[f.key] = `${f.label} must be zero or more`
    else if (f.key === 'noOfSiblings' && value && !Number.isInteger(Number(value))) errors[f.key] = 'Siblings must be a whole number'
    else if (f.key === 'sponsorEmail' && value && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value)) errors[f.key] = 'Enter only the email address, such as name@example.com'
  }
  if (section.key === 'personal') {
    if (model.birthDateBs && !bsToAd(model.birthDateBs)) errors.birthDateBs = 'Not a real BS date. Use year-month-day, such as 2069-07-15'
    else if (model.birthDate && model.birthDate > today()) errors.birthDate = 'Date of birth is in the future. If it is a BS date, use the BS box'
  }
  if (section.key === 'sponsor' && model.sponsorStartDate && model.sponsorEndDate && model.sponsorEndDate < model.sponsorStartDate) {
    errors.sponsorEndDate = 'End date is before the start date'
  }
  return errors
}
