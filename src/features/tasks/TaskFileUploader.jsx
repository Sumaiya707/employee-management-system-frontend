// Main purpose: Provides a drag-and-drop upload area with progress and resume controls.
// The upload area for work evidence, shown in "Update progress" and "Submit for review".
//   - drag files onto it, or choose them (several at once)
//   - every file has its own progress bar and can be removed before saving
//   - after a refresh, unfinished uploads are listed again: choose the same file
//     and only the missing pieces are sent
//   - a lost connection is tried again; then the upload pauses with a Resume button
//
//   taskId    the task
//   onChange  called with { fileIds, busy }: the finished files to attach, and
//             whether an upload is still running (the Save button waits for it)
import { FileIcon, Loader2Icon, PauseIcon, PlayIcon, UploadIcon, XIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { TASK_FILE_ACCEPT, TASK_FILE_MAX_MB, fileExtension, fileSizeText, getDrafts, removeDraft, taskFileProblem, uploadTaskFile } from './taskFileUpload'

// The state of one file in the list:
//   uploading   pieces are being sent
//   paused      stopped (connection lost); Resume continues it
//   needs-file  unfinished upload from before a refresh: choose the same file again
//   ready       uploaded, will be attached when the update is saved
//   failed      refused by the server (shown with the reason; only Remove)
let nextKey = 1

// A list item for a draft the server already knows.
function itemFromDraft(draft) {
  return {
    key: 'draft-' + draft.id,
    name: draft.fileName,
    size: draft.size,
    draft: draft,
    file: null,
    state: draft.status === 'uploaded' ? 'ready' : 'needs-file',
    progress: draft.status === 'uploaded' ? 1 : draft.uploadedParts.length / draft.totalParts,
    error: '',
  }
}

// The same file as an unfinished draft? (same size, same "last changed" time, same type)
function isSameFile(draft, file) {
  return draft.size === file.size && draft.lastModified === file.lastModified && draft.extension === fileExtension(file.name)
}

export function TaskFileUploader({ taskId, onChange }) {
  const [items, setItems] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef(null)
  // The running uploads: key -> { cancelled, currentRequest } (to stop them).
  const uploadsRef = useRef({})

  // Replaces one file item with the given changes.
  function updateItem(key, changes) {
    setItems((list) => list.map((item) => (item.key === key ? { ...item, ...changes } : item)))
  }

  // Load my unsaved files once (they survive a refresh).
  useEffect(() => {
    let isActive = true
    getDrafts(taskId)
      .then((drafts) => {
        if (isActive) {
          setItems(drafts.map(itemFromDraft))
        }
      })
      .catch((error) => toast.error('Your unsaved files could not be loaded', { description: error.message }))
      .finally(() => isActive && setIsLoading(false))
    return () => {
      isActive = false
    }
  }, [taskId])

  // Tell the form which files are ready and whether something is still uploading.
  useEffect(() => {
    const fileIds = items.filter((item) => item.state === 'ready').map((item) => item.draft.id)
    const busy = items.some((item) => item.state === 'uploading')
    onChange({ fileIds: fileIds, busy: busy })
  }, [items, onChange])

  // While uploading, warn before the page is closed or refreshed.
  const isUploading = items.some((item) => item.state === 'uploading')
  useEffect(() => {
    if (!isUploading) {
      return undefined
    }
    function warn(event) {
      event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isUploading])

  // Closing the panel stops the uploads (the pieces sent so far are kept).
  useEffect(() => {
    const uploads = uploadsRef.current
    return () => {
      for (const upload of Object.values(uploads)) {
        upload.cancelled = true
        if (upload.currentRequest) {
          upload.currentRequest.abort()
        }
      }
    }
  }, [])

  // Uploads (or continues) one file of the list.
  async function runUpload(key, file, draft) {
    const upload = { cancelled: false, currentRequest: null }
    uploadsRef.current[key] = upload
    updateItem(key, { state: 'uploading', error: '', file: file })
    try {
      const finished = await uploadTaskFile({
        taskId: taskId,
        file: file,
        draft: draft,
        upload: upload,
        onStarted: (newDraft) => updateItem(key, { draft: newDraft }),
        onProgress: (progress) => updateItem(key, { progress: progress }),
      })
      updateItem(key, { state: 'ready', draft: finished, progress: 1, name: finished.fileName })
    } catch (error) {
      if (upload.cancelled) {
        return
      }
      // Refused by the server (type, size, content, limits): it cannot be continued.
      const refused = [403, 404, 409, 422, 507].includes(error.status) && !(error.errors && error.errors.missingParts)
      updateItem(key, { state: refused ? 'failed' : 'paused', error: error.message })
    } finally {
      delete uploadsRef.current[key]
    }
  }

  // Checks each chosen file and starts its upload.
  function addFiles(fileList) {
    for (const file of Array.from(fileList)) {
      const problem = taskFileProblem(file)
      if (problem) {
        toast.error('File not added', { description: problem })
        continue
      }
      // The same file as an unfinished upload from before? Then continue that one.
      const waiting = items.find((item) => item.state === 'needs-file' && isSameFile(item.draft, file))
      if (waiting) {
        runUpload(waiting.key, file, waiting.draft)
        continue
      }
      const key = 'new-' + nextKey++
      setItems((list) => list.concat({ key: key, name: file.name, size: file.size, draft: null, file: file, state: 'uploading', progress: 0, error: '' }))
      runUpload(key, file, null)
    }
  }

  // Resume a paused upload: ask the server which pieces arrived, send the rest.
  async function handleResume(item) {
    if (!item.draft) {
      runUpload(item.key, item.file, null)
      return
    }
    try {
      const drafts = await getDrafts(taskId)
      const latest = drafts.find((draft) => draft.id === item.draft.id)
      if (!latest) {
        updateItem(item.key, { state: 'failed', error: 'This upload has expired. Please remove it and add the file again.' })
        return
      }
      // Already joined on the server (the answer was lost): nothing left to send.
      if (latest.status === 'uploaded') {
        updateItem(item.key, { state: 'ready', draft: latest, progress: 1, error: '' })
        return
      }
      runUpload(item.key, item.file, latest)
    } catch (error) {
      updateItem(item.key, { error: error.message })
    }
  }

  // Stops and removes a file, also deleting its draft on the server.
  async function handleRemove(item) {
    const upload = uploadsRef.current[item.key]
    if (upload) {
      upload.cancelled = true
      if (upload.currentRequest) {
        upload.currentRequest.abort()
      }
    }
    if (item.draft) {
      try {
        await removeDraft(taskId, item.draft.id)
      } catch (error) {
        // Already gone (404) is fine; anything else is shown.
        if (error.status !== 404) {
          toast.error('File not removed', { description: error.message })
          return
        }
      }
    }
    setItems((list) => list.filter((other) => other.key !== item.key))
  }

  // Adds files dropped onto the upload area.
  function handleDrop(event) {
    event.preventDefault()
    setIsDragging(false)
    addFiles(event.dataTransfer.files)
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Files (optional)</p>
      <div
        onDragOver={(event) => {
          event.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn('flex flex-col items-center gap-2 rounded-md border border-dashed px-3 py-4 text-center', isDragging ? 'border-accent bg-accent/10' : 'bg-card')}
      >
        <UploadIcon className="size-5 text-muted-foreground" aria-hidden="true" />
        <p className="text-[13px] text-muted-foreground">Drag files here, or</p>
        <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current.click()}>
          Choose files
        </Button>
        <p className="text-xs text-muted-foreground">Documents, spreadsheets, slides, pictures, PSD, videos, ZIP and code files. Up to {TASK_FILE_MAX_MB} MB per file.</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={TASK_FILE_ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-label="Choose files"
          onChange={(event) => {
            addFiles(event.target.files)
            event.target.value = ''
          }}
        />
      </div>

      {isLoading ? <p className="text-xs text-muted-foreground">Loading your unsaved files…</p> : null}

      {items.length > 0 ? (
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.key} className="rounded-md border bg-card px-3 py-2">
              <div className="flex items-center gap-2">
                <FileIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium">{item.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {fileSizeText(item.size)} · <FileStateText item={item} />
                  </p>
                </div>
                {item.state === 'paused' ? (
                  <Button
                    type="button"
                    variant="row"
                    size="icon-sm"
                    className="px-0"
                    onClick={() => handleResume(item)}
                    aria-label={'Resume upload of ' + item.name}
                    title="Resume"
                  >
                    <PlayIcon aria-hidden="true" />
                  </Button>
                ) : null}
                <Button type="button" variant="row-danger" size="icon-sm" className="px-0" onClick={() => handleRemove(item)} aria-label={'Remove ' + item.name} title="Remove">
                  <XIcon aria-hidden="true" />
                </Button>
              </div>
              {item.state !== 'ready' && item.state !== 'failed' ? (
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={'Upload of ' + item.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(item.progress * 100)}>
                  <div className="h-full bg-accent transition-[width]" style={{ width: Math.round(item.progress * 100) + '%' }} />
                </div>
              ) : null}
              {item.error ? <p className="mt-1 text-xs text-danger">{item.error}</p> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

// The short status line under a file name.
function FileStateText({ item }) {
  const percent = Math.round(item.progress * 100) + '%'
  if (item.state === 'uploading') {
    return (
      <span className="inline-flex items-center gap-1">
        <Loader2Icon className="size-3 animate-spin" aria-hidden="true" />
        Uploading {percent}
      </span>
    )
  }
  if (item.state === 'paused') {
    return (
      <span className="inline-flex items-center gap-1">
        <PauseIcon className="size-3" aria-hidden="true" />
        Paused at {percent}
      </span>
    )
  }
  if (item.state === 'needs-file') {
    return <span>Unfinished ({percent}). Choose the same file again to continue.</span>
  }
  if (item.state === 'failed') {
    return <span className="text-danger">Not uploaded</span>
  }
  return <span className="text-success">Ready</span>
}
