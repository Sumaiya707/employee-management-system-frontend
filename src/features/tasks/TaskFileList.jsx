// Main purpose: Lists files attached to a task with view and download buttons.
// The files saved with a progress update or a submission (work evidence).
//   View      PDF, pictures, TXT and MP4/WebM up to 100 MB open in a new tab
//   Download  every file; the browser saves it straight from the server, so even
//             very big videos are never held in the page's memory
// The backend checks on every request that the person may see the task.
import { DownloadIcon, EyeIcon, FileIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { viewFile } from '@/lib/download'
import { VIEW_MAX_BYTES, fileSizeText, taskFileUrl } from './taskFileUpload'

export function TaskFileList({ taskId, files }) {
  // Nothing to show when no files are attached.
  if (!files || files.length === 0) {
    return null
  }

  // Opens a file in a new browser tab.
  async function handleView(file) {
    try {
      await viewFile('/tasks/' + taskId + '/files/' + file.id)
    } catch (error) {
      toast.error('File not opened', { description: error.message })
    }
  }

  return (
    <ul className="mt-2 space-y-1">
      {files.map((file) => (
        <li key={file.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md bg-muted/40 px-2 py-1">
          <FileIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-[13px]">{file.fileName}</span>
          <span className="text-xs text-muted-foreground">{fileSizeText(file.size)}</span>
          {file.canView && file.size <= VIEW_MAX_BYTES ? (
            <Button variant="row" size="icon-sm" className="px-0" onClick={() => handleView(file)} aria-label={'View ' + file.fileName} title="View">
              <EyeIcon aria-hidden="true" />
            </Button>
          ) : null}
          {/* Downloads the file directly from the server. */}
          <Button variant="row" size="icon-sm" className="px-0" asChild aria-label={'Download ' + file.fileName} title="Download">
            <a href={taskFileUrl(taskId, file.id, true)} download={file.fileName}>
              <DownloadIcon aria-hidden="true" />
            </a>
          </Button>
        </li>
      ))}
    </ul>
  )
}
