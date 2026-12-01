// Downloads a report file (CSV or PDF) from the backend.
// The backend checks the permission and the data scope and builds the file;
// this function only asks for it and saves it.
import { API_BASE_URL, toQueryString } from '@/api/baseApi'

//   path      e.g. '/attendance/export/csv'
//   params    the page's current filters, e.g. { from: '2026-11-01', status: 'closed' }
//   fileName  the name used if the server does not send one, e.g. 'attendance-report.csv'
export async function downloadReport(path, params, fileName) {
  // credentials: 'include' sends the login cookie, the same as every other API call.
  const response = await fetch(API_BASE_URL + path + toQueryString(params), { credentials: 'include' })

  if (!response.ok) {
    // The backend explains the problem in JSON, e.g. "This report has 7240 rows; the limit is 5000 ...".
    let message = 'The report could not be downloaded. Please try again.'
    try {
      const body = await response.json()
      if (body && body.message) {
        message = body.message
      }
    } catch {
      // Not JSON (for example the server is down): keep the general message.
    }
    throw new Error(message)
  }

  // The file name chosen by the server, e.g. attachment; filename="attendance-report-2026-12-01.csv"
  const disposition = response.headers.get('Content-Disposition') || ''
  const match = disposition.match(/filename="([^"]+)"/)
  if (match) {
    fileName = match[1]
  }

  // Save the file: make a temporary link to the downloaded data and click it.
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Free the memory a moment later, once the browser has started saving the file.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
