// Main purpose: Handles task file checks, chunk uploads, drafts and file URLs.
// Uploading task files (work evidence) in pieces, so that big files work and an
// interrupted upload can continue. Backend: services/taskFile.service.js.
//
//   1. startUpload     the server checks the file and answers with a draft
//                      (its id, the piece size and the number of pieces)
//   2. sendPiece       every piece is sent on its own; the server writes down
//                      each piece that arrived
//   3. finishUpload    the server joins the pieces and checks the content
//
// After a browser refresh, getDrafts returns the unfinished uploads with the
// pieces that already arrived; the person selects the same file again and only
// the missing pieces are sent.
//
// These are plain functions (not RTK Query) because the progress bar needs the
// browser's XMLHttpRequest: fetch() cannot report how much of an upload was sent.
import { API_BASE_URL } from '@/api/baseApi'

// The same list as the backend (utils/taskFileTypes.js). No programs (.exe ...).
export const TASK_FILE_EXTENSIONS = [
  'pdf', 'doc', 'docx', 'txt', 'xls', 'xlsx', 'csv', 'ppt', 'pptx',
  'jpg', 'jpeg', 'png', 'webp', 'psd', 'mp4', 'mov', 'webm', 'zip',
  'ipynb', 'js', 'jsx', 'html', 'css', 'json', 'py',
]
// For the file picker: which files it offers.
export const TASK_FILE_ACCEPT = TASK_FILE_EXTENSIONS.map((extension) => '.' + extension).join(',')

// The largest single file: 20 MB (the same as TASK_FILE_MAX_MB on the backend,
// which checks it again and has the final say).
export const TASK_FILE_MAX_MB = 20
export const TASK_FILE_SIZE_MESSAGE = 'File size must not exceed ' + TASK_FILE_MAX_MB + ' MB.'

// Files up to this size can be opened in a new tab (they are loaded into memory
// first); bigger files can only be downloaded.
export const VIEW_MAX_BYTES = 100 * 1024 * 1024

// How often one piece is tried before the upload pauses.
const PIECE_ATTEMPTS = 3

// "Report.Final.PDF" -> "pdf"
export function fileExtension(fileName) {
  const dot = fileName.lastIndexOf('.')
  return dot === -1 ? '' : fileName.slice(dot + 1).toLowerCase()
}

// A problem with the chosen file as text, or null when it may be uploaded.
// (The backend checks again, also the size limits and the real content.)
export function taskFileProblem(file) {
  if (!TASK_FILE_EXTENSIONS.includes(fileExtension(file.name))) {
    return file.name + ': this type of file is not allowed.'
  }
  if (file.size === 0) {
    return file.name + ': the file is empty.'
  }
  if (file.size > TASK_FILE_MAX_MB * 1024 * 1024) {
    return file.name + ': ' + TASK_FILE_SIZE_MESSAGE
  }
  return null
}

// 2048 -> "2 KB", 3145728 -> "3.0 MB", 2147483648 -> "2.00 GB"
export function fileSizeText(bytes) {
  if (bytes >= 1024 * 1024 * 1024) {
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB'
  }
  if (bytes >= 1024 * 1024) {
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }
  return Math.max(1, Math.round(bytes / 1024)) + ' KB'
}

// The address of a task file (the backend checks who may open it).
export function taskFileUrl(taskId, fileId, download) {
  return API_BASE_URL + '/tasks/' + taskId + '/files/' + fileId + (download ? '?download=1' : '')
}

// A JSON request with the login cookie. Returns the "data" of the answer,
// or throws an Error with the server's message (and its field errors).
async function requestJson(method, path, body) {
  const options = { method: method, credentials: 'include', headers: { Accept: 'application/json' } }
  if (body) {
    options.headers['Content-Type'] = 'application/json'
    options.body = JSON.stringify(body)
  }
  let response
  try {
    response = await fetch(API_BASE_URL + path, options)
  } catch {
    throw new Error('No connection to the server. Check your network and try again.')
  }
  let answer = null
  try {
    answer = await response.json()
  } catch {
    // not JSON (for example the server is down)
  }
  if (!response.ok) {
    const error = new Error((answer && answer.message) || 'The request failed. Please try again.')
    error.status = response.status
    error.errors = (answer && answer.data && answer.data.errors) || {}
    throw error
  }
  return answer ? answer.data : null
}

// GET: my unsaved files of this task (finished drafts and unfinished uploads).
export async function getDrafts(taskId) {
  const data = await requestJson('GET', '/tasks/' + taskId + '/files/drafts')
  return data.files
}

// DELETE: removes one of my unsaved files.
export async function removeDraft(taskId, fileId) {
  await requestJson('DELETE', '/tasks/' + taskId + '/files/' + fileId)
}

// Sends one piece with XMLHttpRequest, reporting how many bytes were sent.
//   upload.cancel() stops it (see uploadTaskFile).
function sendPiece(taskId, fileId, partNumber, blob, onSent, upload) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    upload.currentRequest = xhr
    xhr.open('PUT', API_BASE_URL + '/tasks/' + taskId + '/files/' + fileId + '/parts/' + partNumber)
    xhr.withCredentials = true // send the login cookie
    xhr.setRequestHeader('Content-Type', 'application/octet-stream')
    xhr.setRequestHeader('Accept', 'application/json')
    xhr.upload.onprogress = (event) => onSent(event.loaded)
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve()
        return
      }
      let message = 'A piece of the file could not be sent.'
      try {
        message = JSON.parse(xhr.responseText).message || message
      } catch {
        // keep the general message
      }
      const error = new Error(message)
      error.status = xhr.status
      reject(error)
    }
    xhr.onerror = () => reject(new Error('The connection was interrupted.'))
    xhr.onabort = () => reject(new Error('cancelled'))
    xhr.send(blob)
  })
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Uploads one file, or continues an unfinished upload of it.
 * @param {object} options
 *   taskId      the task
 *   file        the File the person chose
 *   draft       null for a new upload; the unfinished draft to continue it
 *   onStarted   called with the new draft once the server accepted the file
 *   onProgress  called with a number from 0 to 1
 *   upload      an object { cancelled, currentRequest }: set cancelled = true and
 *               abort currentRequest to stop (the pieces sent so far are kept)
 * @returns {Promise<object>} the finished draft
 */
export async function uploadTaskFile({ taskId, file, draft, onStarted, onProgress, upload }) {
  // 1. Start (or continue).
  if (!draft) {
    const data = await requestJson('POST', '/tasks/' + taskId + '/files', {
      fileName: file.name,
      size: file.size,
      lastModified: file.lastModified,
    })
    draft = data.file
    onStarted(draft)
  }

  // 2. Send the missing pieces, one after the other.
  const arrived = new Set(draft.uploadedParts)
  // Count the bytes that were already uploaded before continuing.
  let doneBytes = 0
  for (const partNumber of arrived) {
    doneBytes += Math.min(draft.partSize, file.size - (partNumber - 1) * draft.partSize)
  }
  // Show progress from the pieces that are already done.
  onProgress(doneBytes / file.size)

  for (let partNumber = 1; partNumber <= draft.totalParts; partNumber++) {
    if (arrived.has(partNumber)) {
      continue
    }
    const start = (partNumber - 1) * draft.partSize
    const piece = file.slice(start, start + draft.partSize)

    // A lost connection is tried again a few times (after 2 s, then 4 s).
    for (let attempt = 1; attempt <= PIECE_ATTEMPTS; attempt++) {
      if (upload.cancelled) {
        throw new Error('cancelled')
      }
      try {
        await sendPiece(taskId, draft.id, partNumber, piece, (sent) => onProgress((doneBytes + sent) / file.size), upload)
        break
      } catch (error) {
        // The server refused the piece (not a network problem), or it is the last try.
        const refused = error.status && error.status < 500
        if (upload.cancelled || refused || attempt === PIECE_ATTEMPTS) {
          throw error
        }
        await wait(attempt * 2000)
      }
    }
    doneBytes += piece.size
    onProgress(doneBytes / file.size)
  }

  // 3. Join the pieces and check the content.
  const data = await requestJson('POST', '/tasks/' + taskId + '/files/' + draft.id + '/complete')
  return data.file
}
