import axios from 'axios'

export const http = axios.create({ baseURL: import.meta.env.VITE_API_URL })

const data = (request) => request.then((r) => r.data.data)
const form = (fields) => {
  const body = new FormData()
  for (const [key, value] of Object.entries(fields)) if (value != null) body.append(key, value)
  return body
}

export default {
  signIn: (credentials) => http.post('/admins/sign-in', credentials).then((r) => r.data),
  me: () => data(http.get('/admins/own-detail')),
  changePassword: (body) => http.put('/admins/change-password', body),
  team: () => data(http.get('/admins')),
  addMember: (body) => data(http.post('/admins', body)),
  updateMember: (id, body) => data(http.patch(`/admins/${id}`, body)),

  students: (archived = false) => data(http.get('/students', { params: archived ? { archived: true } : {} })),
  student: (id) => data(http.get(`/students/${id}`)),
  createStudent: (body) => data(http.post('/students/create', body)),
  updateStudent: (id, body) => http.patch(`/students/${id}`, body),
  archiveStudent: (id) => http.delete(`/students/${id}`),
  restoreStudent: (id) => http.post(`/students/${id}/restore`),
  mergeSponsors: (from, to) => data(http.post('/students/merge-sponsors', { from, to })),
  uploadProfilePhoto: (studentId, file) => data(http.post('/students/profile-pic', form({ studentId, file }))),
  uploadBirthCertificate: (studentId, file) => data(http.post('/students/birth-certificate', form({ studentId, file }))),

  addReportCard: (fields) => data(http.post('/report-cards/create', form(fields))),
  editReportCard: (id, body) => http.patch(`/report-cards/${id}`, body),
  replaceReportCard: (reportCardId, file) => http.put('/report-cards/update-file', form({ reportCardId, file })),
  removeReportCard: (id) => http.delete(`/report-cards/${id}`),
  addPhoto: (fields) => data(http.post('/photos/create', form(fields))),
  captionPhoto: (id, caption) => http.patch(`/photos/${id}`, { caption }),
  removePhoto: (id) => http.delete(`/photos/${id}`),
  addAgreement: (fields) => data(http.post('/sponsor/create', form(fields))),
  captionAgreement: (id, caption) => http.patch(`/sponsor/${id}`, { caption }),
  removeAgreement: (id) => http.delete(`/sponsor/${id}`),

  activity: (params) => data(http.get('/audit-logs', { params })),
  file: (path) => http.get(path, { responseType: 'blob' }).then((r) => r.data),
}

export function errorMessage (error) {
  if (!error.response) return 'Cannot reach the server. Check your connection and try again.'
  if (error.response.status === 413) return 'That file is over 10 MB. Choose a smaller one.'
  if (error.response.status === 429) return 'Too many tries. Wait a minute, then try again.'
  if (error.response.status >= 500) return 'The server had a problem. Try again, and tell your system admin if it keeps happening.'
  const message = error.response.data?.message
  return [message].flat().filter(Boolean).join('. ') || 'That did not work. Try again.'
}
