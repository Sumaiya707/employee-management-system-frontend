// Main purpose: Downloads and opens backend files such as reports and attachments.

// Downloads or opens a file from the backend: report exports (CSV or PDF) and
// leave supporting documents. The backend checks the permission and the data scope;
// these functions only ask for the file (with the login cookie) and save or show it.
import { API_BASE_URL, toQueryString } from '@/api/baseApi'

// Asks the backend for a file. Throws an Error with the backend's message when it fails.
async function fetchFile(path, params, failMessage) {
  // credentials: 'include' sends the login cookie, the same as every other API call.
  const response = await fetch(API_BASE_URL + path + toQueryString(params), { credentials: 'include' })

  if (!response.ok) {
    // The backend explains the problem in JSON, e.g. "This report has 7240 rows; the limit is 5000 ...".
    let message = failMessage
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
  return response
}

// Saves a file.
//   path      e.g. '/attendance/export/csv'
//   params    e.g. the page's current filters { from: '2026-11-01', status: 'closed' }
//   fileName  the name used if the server does not send one, e.g. 'attendance-report.csv'
export async function downloadReport(path, params, fileName) {
  const response = await fetchFile(path, params, 'The file could not be downloaded. Please try again.')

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

// Shows a file (a PDF or an image) in a new browser tab, e.g. path '/leaves/<id>/documents/<id>'.
export async function viewFile(path) {
  // Open the tab straight away, while the click is still happening: a tab opened
  // later (after waiting for the file) would be blocked as a pop-up.
  const tab = window.open('', '_blank')
  if (!tab) {
    throw new Error('Please allow pop-ups for this site to view the file, or use Download.')
  }
  try {
    const response = await fetchFile(path, {}, 'The file could not be opened. Please try again.')
    const blob = await response.blob()
    // A temporary address for the downloaded file, shown in the new tab.
    const url = URL.createObjectURL(blob)
    tab.location.href = url
    // Free the memory after a minute (the tab has shown the file by then).
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  } catch (error) {
    tab.close()
    throw error
  }
}
