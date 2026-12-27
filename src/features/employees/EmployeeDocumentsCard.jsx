// "Documents" card of an employee's personnel record: CV, certificates and
// employment documents. Used on Employee Records (HR and Super Admin) and on
// My Personnel Information (the employee's own record).
//   employeeId  the employee record the documents belong to
//   canDelete   true for HR and Super Admin (employees can view and upload, never delete)
//   embedded    true inside another card (My Personnel Information): renders the
//               document controls and list without its own Card wrapper
// The backend decides who may see and change what; this card only shows the buttons.
import { DownloadIcon, EyeIcon, FileTextIcon, Loader2Icon, Trash2Icon, UploadIcon } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ErrorState, LoadingRows } from '@/components/QueryState'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { NativeSelect } from '@/components/ui/input'
import { normalizeError } from '@/lib/apiError'
import { downloadReport, viewFile } from '@/lib/download'
import { formatDate, fullName } from '@/lib/format'
import { useDeleteEmployeeDocumentMutation, useListEmployeeDocumentsQuery, useUploadEmployeeDocumentMutation } from './employeesApi'

// The four categories (no identity documents are collected).
const CATEGORY_LABELS = {
  cv: 'CV / Resume',
  education: 'Educational certificate',
  training: 'Training or professional certificate',
  employment: 'Employment document',
}
// The same file rules as the backend (which also checks the file's real content).
const DOCUMENT_TYPES = ['application/pdf', 'image/jpeg', 'image/png']
const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024 // 10 MB
const DOCUMENT_ACCEPT = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png'

// 2048 -> "2 KB", 3145728 -> "3.0 MB"
function fileSizeText(bytes) {
  if (bytes >= 1024 * 1024) {
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }
  return Math.max(1, Math.round(bytes / 1024)) + ' KB'
}

export function EmployeeDocumentsCard({ employeeId, canDelete = false, embedded = false }) {
  const documents = useListEmployeeDocumentsQuery(employeeId)
  const [uploadDocument, uploadState] = useUploadEmployeeDocumentMutation()
  const [deleteDocument, deleteState] = useDeleteEmployeeDocumentMutation()
  // The category chosen for the next upload.
  const [category, setCategory] = useState('cv')
  // The document waiting for the delete confirmation, or null.
  const [deleteTarget, setDeleteTarget] = useState(null)
  // The hidden file picker; the Upload button opens it.
  const fileInputRef = useRef(null)

  async function handleFileChosen(event) {
    const file = event.target.files[0]
    // Empty the picker, so choosing the same file again also works.
    event.target.value = ''
    if (!file) {
      return
    }
    if (!DOCUMENT_TYPES.includes(file.type)) {
      toast.error('Document not uploaded', { description: file.name + ': please choose a PDF, JPG or PNG file.' })
      return
    }
    if (file.size > MAX_DOCUMENT_BYTES) {
      toast.error('Document not uploaded', { description: file.name + ': a document must be at most 10 MB.' })
      return
    }
    try {
      await uploadDocument({ employeeId: employeeId, category: category, file: file }).unwrap()
      toast.success('Document uploaded', { description: CATEGORY_LABELS[category] + ': ' + file.name })
    } catch (error) {
      toast.error('Document not uploaded', { description: normalizeError(error).message })
    }
  }

  // The address of one document; the backend checks who may see it.
  function documentPath(document) {
    return '/employees/' + employeeId + '/documents/' + document.id
  }

  async function view(document) {
    try {
      await viewFile(documentPath(document))
    } catch (error) {
      toast.error('Document not opened', { description: error.message })
    }
  }

  async function download(document) {
    try {
      await downloadReport(documentPath(document), { download: '1' }, document.fileName)
    } catch (error) {
      toast.error('Document not downloaded', { description: error.message })
    }
  }

  async function confirmDelete() {
    try {
      await deleteDocument({ employeeId: employeeId, documentId: deleteTarget.id }).unwrap()
      toast.success('Document deleted')
      setDeleteTarget(null)
    } catch (error) {
      toast.error('Document not deleted', { description: normalizeError(error).message })
    }
  }

  let content
  if (documents.isLoading) {
    content = <LoadingRows rows={2} />
  } else if (documents.isError) {
    content = <ErrorState error={documents.error} onRetry={documents.refetch} />
  } else if (documents.data.length === 0) {
    content = <p className="text-sm text-muted-foreground">No documents yet.</p>
  } else {
    content = (
      <div>
        <div className="-mx-5 flex items-center justify-between gap-2 border-y border-border bg-muted px-5 py-2.5 text-xs font-bold tracking-[0.06em] text-foreground uppercase">
          <span className="flex items-center gap-2">
            <span className="size-4 shrink-0" aria-hidden="true" />
            <span>Document</span>
          </span>
          <span>Action</span>
        </div>
        <ul className="divide-y">
          {documents.data.map((document) => (
            <li key={document.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div className="flex min-w-0 items-start gap-2">
                <FileTextIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{document.fileName}</p>
                  <p className="text-xs text-muted-foreground">
                    {CATEGORY_LABELS[document.category]} · {fileSizeText(document.size)} · {formatDate(document.uploadedAt)}
                    {document.uploadedBy ? ' by ' + fullName(document.uploadedBy) : ''}
                  </p>
                </div>
              </div>
              <div className="flex gap-1">
                <Button variant="row" size="icon-sm" className="px-0" onClick={() => view(document)} aria-label={'View ' + document.fileName} title="View">
                  <EyeIcon aria-hidden="true" />
                </Button>
                <Button
                  variant="row"
                  size="icon-sm"
                  className="px-0"
                  onClick={() => download(document)}
                  aria-label={'Download ' + document.fileName}
                  title="Download"
                >
                  <DownloadIcon aria-hidden="true" />
                </Button>
                {canDelete ? (
                  <Button
                    variant="row-danger"
                    size="icon-sm"
                    className="px-0"
                    onClick={() => setDeleteTarget(document)}
                    aria-label={'Delete ' + document.fileName}
                    title="Delete"
                  >
                    <Trash2Icon aria-hidden="true" />
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  const body = (
    <div className="flex flex-col gap-4">
      {/* Upload: choose the category first, then the file. */}
      <div className="flex flex-wrap items-center gap-2">
        <NativeSelect aria-label="Document category" className="w-auto" value={category} onChange={(event) => setCategory(event.target.value)}>
          {Object.keys(CATEGORY_LABELS).map((key) => (
            <option key={key} value={key}>
              {CATEGORY_LABELS[key]}
            </option>
          ))}
        </NativeSelect>
        <input ref={fileInputRef} type="file" accept={DOCUMENT_ACCEPT} className="hidden" onChange={handleFileChosen} />
        <Button variant="outline" size="sm" disabled={uploadState.isLoading} onClick={() => fileInputRef.current.click()}>
          {uploadState.isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <UploadIcon aria-hidden="true" />}
          Upload document
        </Button>
      </div>
      {content}
    </div>
  )

  const confirmDialog = (
    <ConfirmDialog
      open={Boolean(deleteTarget)}
      onOpenChange={(open) => {
        if (!open) {
          setDeleteTarget(null)
        }
      }}
      title={deleteTarget ? 'Delete "' + deleteTarget.fileName + '"?' : ''}
      description="The document is removed permanently from the employee's record."
      confirmText="Delete"
      destructive
      isWorking={deleteState.isLoading}
      onConfirm={confirmDelete}
    />
  )

  if (embedded) {
    return (
      <>
        {body}
        {confirmDialog}
      </>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Documents</CardTitle>
          <CardDescription>CV, certificates and employment documents. PDF, JPG or PNG, at most 10 MB each. Identity documents are not collected.</CardDescription>
        </div>
      </CardHeader>
      <CardContent>{body}</CardContent>
      {confirmDialog}
    </Card>
  )
}
