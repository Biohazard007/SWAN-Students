import { SECTIONS } from './fields.js'

const VERBS = {
  created_student: ['added', ''], updated_student: ['updated', ''], archived_student: ['archived', ''], restored_student: ['restored', ''],
  uploaded_profile_photo: ['added a profile photo for', ''], uploaded_birth_certificate: ['added a birth certificate for', ''],
  uploaded_report_card: ['added a report card for', ''], updated_report_card: ['edited a report card for', ''], replaced_report_card: ['replaced a report card file for', ''], removed_report_card: ['removed a report card from', ''],
  uploaded_photo: ['added a photo of', ''], captioned_photo: ['captioned a photo of', ''], removed_photo: ['removed a photo of', ''],
  uploaded_agreement: ['added a sponsorship document for', ''], captioned_agreement: ['renamed a sponsorship document for', ''], removed_agreement: ['removed a sponsorship document from', ''],
  added_member: ['gave', 'an account'], updated_member: ['changed the account of', ''],
}
const OWN = { signed_in: 'signed in', changed_password: 'changed their password' }

/** { verb, subject, after }: "Sunita" + "updated" + "Asha". */
export function describe ({ action, subject }) {
  if (OWN[action]) return { verb: OWN[action], subject: '', after: '' }
  const [verb, after] = VERBS[action] || [action.replace(/_/g, ' '), '']
  return { verb, subject, after }
}

const LABELS = Object.fromEntries(SECTIONS.flatMap((s) => s.fields.map((f) => [f.key, f.label])))
Object.assign(LABELS, { birthDate: 'Date of birth (AD)', birthDateBs: 'Date of birth (BS)', year: 'Year', caption: 'Caption', role: 'Role', access: 'Access', password: 'Password' })
export const fieldLabel = (key) => LABELS[key] || key
