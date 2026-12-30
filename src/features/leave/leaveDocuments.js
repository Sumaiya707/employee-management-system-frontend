// Main purpose: Shared rules for validating and formatting leave supporting documents.
// The rules for supporting documents on leave requests, used by the leave form
// and the request details. The backend checks the same rules again (and also
// checks the file's real content), so these only give a quick, clear message.

// PDF, JPG / JPEG (both "image/jpeg") and PNG.
export const DOCUMENT_TYPES = ['application/pdf', 'image/jpeg', 'image/png']
export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024 // 5 MB
export const MAX_DOCUMENTS = 2
// For the file picker: which files it offers.
export const DOCUMENT_ACCEPT = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png'

// A problem with the chosen file as text, or null when it is fine.
export function documentProblem(file) {
  // Reject files with the wrong type or a size above the limit.
  if (!DOCUMENT_TYPES.includes(file.type)) {
    return file.name + ': please choose a PDF, JPG or PNG file.'
  }
  if (file.size > MAX_DOCUMENT_BYTES) {
    return file.name + ': a document must be at most 5 MB.'
  }
  return null
}

// 2048 -> "2 KB", 3145728 -> "3.0 MB"
export function fileSizeText(bytes) {
  // Show megabytes with one decimal, otherwise round up to kilobytes.
  if (bytes >= 1024 * 1024) {
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }
  return Math.max(1, Math.round(bytes / 1024)) + ' KB'
}
