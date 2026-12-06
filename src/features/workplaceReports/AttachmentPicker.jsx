// Choose files for a new report: preview them and remove them before submitting.
// The files are only uploaded after the report itself is saved (ReportFormDialog).
//   files     list of { file, previewUrl } chosen so far
//   onChange  receives the new list after adding or removing a file
import { FileTextIcon, PaperclipIcon, XIcon } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { fileSizeText } from '@/features/leave/leaveDocuments'
import { FILE_ACCEPT, MAX_FILES, fileProblem } from './reportOptions'

export function AttachmentPicker({ files, onChange, disabled }) {
  // The hidden file input; the "Add files" button opens it
  const fileInputRef = useRef(null)
  const [problem, setProblem] = useState(null)

  // Add chosen files after checking type, size and count
  function handleFilesChosen(event) {
    const chosen = Array.from(event.target.files)
    // Empty the input, so choosing the same file again works
    event.target.value = ''
    setProblem(null)

    const list = files.slice()
    for (const file of chosen) {
      const fileError = fileProblem(file)
      if (fileError) {
        setProblem(fileError)
      } else if (list.length >= MAX_FILES) {
        setProblem('You can attach at most ' + MAX_FILES + ' files.')
      } else {
        // Images get a preview address; other files show an icon
        let previewUrl = null
        if (file.type.startsWith('image/')) {
          previewUrl = URL.createObjectURL(file)
        }
        list.push({ file: file, previewUrl: previewUrl })
      }
    }
    onChange(list)
  }

  // Remove an attachment before submitting the report
  function removeFile(index) {
    const list = files.slice()
    const removed = list.splice(index, 1)[0]
    if (removed.previewUrl) {
      URL.revokeObjectURL(removed.previewUrl)
    }
    setProblem(null)
    onChange(list)
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium">Attachments (optional)</p>
          <p className="text-xs text-muted-foreground">PDF, JPG, PNG, WebP or DOCX, at most 10 MB each, up to {MAX_FILES} files.</p>
        </div>
        <input ref={fileInputRef} type="file" multiple accept={FILE_ACCEPT} className="hidden" onChange={handleFilesChosen} />
        <Button variant="outline" size="sm" disabled={disabled || files.length >= MAX_FILES} onClick={() => fileInputRef.current.click()}>
          <PaperclipIcon aria-hidden="true" />
          Add files
        </Button>
      </div>

      {problem ? <p className="text-xs text-danger">{problem}</p> : null}

      {files.length > 0 ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {files.map((item, index) => (
            <li key={item.file.name + index} className="flex items-center gap-3 rounded-md border p-2">
              {/* Show file previews before submission */}
              {item.previewUrl ? (
                <img src={item.previewUrl} alt="" className="size-12 shrink-0 rounded object-cover" />
              ) : (
                <span className="flex size-12 shrink-0 items-center justify-center rounded bg-muted text-muted-foreground">
                  <FileTextIcon className="size-5" aria-hidden="true" />
                </span>
              )}
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm">{item.file.name}</span>
                <span className="text-xs text-muted-foreground">{fileSizeText(item.file.size)}</span>
              </span>
              <Button variant="ghost" size="icon-sm" onClick={() => removeFile(index)} disabled={disabled} aria-label={'Remove ' + item.file.name}>
                <XIcon aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
