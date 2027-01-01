
// Main purpose: Employee record-এর Documents section manage করে।
// CV, certificates এবং employment documents upload, view, download ও delete করা যায়.

// ********** IMPORTS: প্রয়োজনীয় icons, hooks এবং shared components **********
import {
  DownloadIcon,
  EyeIcon,
  FileTextIcon,
  Loader2Icon,
  Trash2Icon,
  UploadIcon,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ErrorState, LoadingRows } from '@/components/QueryState'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { NativeSelect } from '@/components/ui/input'

import { normalizeError } from '@/lib/apiError'
import { downloadReport, viewFile } from '@/lib/download'
import { formatDate, fullName } from '@/lib/format'

import {
  useDeleteEmployeeDocumentMutation,
  useListEmployeeDocumentsQuery,
  useUploadEmployeeDocumentMutation,
} from './employeesApi'

// ********** DOCUMENT CATEGORY: চার ধরনের document রাখা যাবে ************************
// Identity document collect করা হয় না।
const CATEGORY_LABELS = {
  cv: 'CV / Resume',
  education: 'Educational certificate',
  training: 'Training or professional certificate',
  employment: 'Employment document',
}

// ********** FILE RULES: allowed file types এবং maximum size *************************************
const DOCUMENT_TYPES = ['application/pdf', 'image/jpeg', 'image/png']
const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024 // 10 MB
const DOCUMENT_ACCEPT = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png'

// ********** FILE SIZE: bytes-কে readable KB অথবা MB format-এ দেখায় *************************
function fileSizeText(bytes) {
  if (bytes >= 1024 * 1024) {
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }
  return Math.max(1, Math.round(bytes / 1024)) + ' KB'
}

// ********** MAIN COMPONENT: Employee Documents section **********
export function EmployeeDocumentsCard({
  employeeId,
  canDelete = false,
  embedded = false,
}) {
  // Employee-এর document list backend থেকে আনে।****************
  const documents = useListEmployeeDocumentsQuery(employeeId)

  // Document upload এবং delete করার API mutations।************
  const [uploadDocument, uploadState] = useUploadEmployeeDocumentMutation()
  const [deleteDocument, deleteState] = useDeleteEmployeeDocumentMutation()

  // পরবর্তী upload-এর জন্য selected document category। User category change করলে state update হয়।
  const [category, setCategory] = useState('cv')

  // Delete confirmation-এর জন্য selected document।
  const [deleteTarget, setDeleteTarget] = useState(null)

  // Hidden file picker reference; Upload button এটি open করে।
  const fileInputRef = useRef(null)

  // ********** UPLOAD DOCUMENT: file validation এবং upload ***********************************
  async function handleFileChosen(event) {
    const file = event.target.files[0]

    // একই file আবার select করলেও যেন কাজ করে।
    event.target.value = ''

    if (!file) {
      return
    }

    // Allowed file type check।
    if (!DOCUMENT_TYPES.includes(file.type)) {
      toast.error('Document not uploaded', {
        description:
          file.name + ': please choose a PDF, JPG or PNG file.',
      })
      return
    }

    // Maximum file size check।
    if (file.size > MAX_DOCUMENT_BYTES) {
      toast.error('Document not uploaded', {
        description:
          file.name + ': a document must be at most 10 MB.',
      })
      return
    }

    // Valid file হলে backend API দিয়ে upload করে*****************************।
    try {
      await uploadDocument({
        employeeId: employeeId,
        category: category,
        file: file,
      }).unwrap()

      toast.success('Document uploaded', {
        description: CATEGORY_LABELS[category] + ': ' + file.name,
      })
    } catch (error) {
      toast.error('Document not uploaded', {
        description: normalizeError(error).message,
      })
    }
  }

  // ********** DOCUMENT PATH: নির্দিষ্ট document-এর API path তৈরি **********
  function documentPath(document) {
    return '/employees/' + employeeId + '/documents/' + document.id
  }

  // ********** VIEW DOCUMENT: browser-এ document open করে *******************
  async function view(document) {
    try {
      await viewFile(documentPath(document))
    } catch (error) {
      toast.error('Document not opened', {
        description: error.message,
      })
    }
  }

  // ********** DOWNLOAD DOCUMENT: selected document download করে ******************
  async function download(document) {
    try {
      await downloadReport(
        documentPath(document),
        { download: '1' },
        document.fileName,
      )
    } catch (error) {
      toast.error('Document not downloaded', {
        description: error.message,
      })
    }
  }

  // ********** DELETE DOCUMENT: confirmation-এর পর document delete *******************
  async function confirmDelete() {
    try {
      await deleteDocument({
        employeeId: employeeId,
        documentId: deleteTarget.id,
      }).unwrap()

      toast.success('Document deleted')
      setDeleteTarget(null)
    } catch (error) {
      toast.error('Document not deleted', {
        description: normalizeError(error).message,
      })
    }
  }

  // ********** DOCUMENT LIST: loading, error, empty অথবা document data **********
  let content

  if (documents.isLoading) {
    content = <LoadingRows rows={2} />
  } else if (documents.isError) {
    content = (
      <ErrorState
        error={documents.error}
        onRetry={documents.refetch}
      />
    )
  } else if (documents.data.length === 0) {
    content = (
      <p className="text-sm text-muted-foreground">
        No documents yet.
      </p>
    )
  } else {
    content = (
      <div>
        {/* ********** TABLE HEADER: Document এবং Action column ********** */}
        <div className="-mx-5 flex items-center justify-between gap-2 border-y border-border bg-muted px-5 py-2.5 text-xs font-bold tracking-[0.06em] text-foreground uppercase">
          <span className="flex items-center gap-2">
            <span className="size-4 shrink-0" aria-hidden="true" />
            <span>Document</span>
          </span>

          <span>Action</span>
        </div>

        {/* ********** DOCUMENT ITEMS: প্রতিটি uploaded document দেখায় *********************************** */}
        <ul className="divide-y">
          {documents.data.map((document) => (
            <li
              key={document.id}
              className="flex flex-wrap items-center justify-between gap-2 py-2.5"
            >
              {/* ********** DOCUMENT INFORMATION: File name, category, file size, upload date এবং কে upload করেছে সেই details দেখায় ********** */}
              <div className="flex min-w-0 items-start gap-2">
                <FileTextIcon
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />

                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {document.fileName}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {CATEGORY_LABELS[document.category]} ·{' '}
                    {fileSizeText(document.size)} ·{' '}
                    {formatDate(document.uploadedAt)}
                    {document.uploadedBy
                      ? ' by ' + fullName(document.uploadedBy)
                      : ''}
                  </p>
                </div>
              </div>

              {/* ************************* DOCUMENT ACTIONS: View, Download এবং Delete ********** */}
              <div className="flex gap-1">
                {/* Document browser-এ দেখায় */}
                <Button
                  variant="row"
                  size="icon-sm"
                  className="px-0"
                  onClick={() => view(document)}
                  aria-label={'View ' + document.fileName}
                  title="View"
                >
                  <EyeIcon aria-hidden="true" />
                </Button>

                {/* Document download করে */}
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

                {/* HR এবং Super Admin-এর জন্য Delete button */}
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

  // ********** UPLOAD AREA: category select এবং file upload button ************************
  const body = (
    <div className="flex flex-col gap-4">
      {/* আগে document category select,     তারপর file upload */}
      <div className="flex flex-wrap items-center gap-2">
        <NativeSelect
          aria-label="Document category"
          className="w-auto"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          {Object.keys(CATEGORY_LABELS).map((key) => (
            <option key={key} value={key}>
              {CATEGORY_LABELS[key]}
            </option>
          ))}
        </NativeSelect>

        {/* Hidden input: button click করলে file picker open হয় */}
        <input
          ref={fileInputRef}
          type="file"
          accept={DOCUMENT_ACCEPT}
          className="hidden"
          onChange={handleFileChosen}
        />

        <Button
          variant="outline"
          size="sm"
          disabled={uploadState.isLoading}
          onClick={() => fileInputRef.current.click()}
        >
          {uploadState.isLoading ? (
            <Loader2Icon className="animate-spin" aria-hidden="true" />
          ) : (
            <UploadIcon aria-hidden="true" />
          )}
          Upload document
        </Button>
      </div>

      {/* Loading, error, empty state অথবা uploaded documents */}
      {content}
    </div>
  )

  // ********** DELETE CONFIRMATION: delete করার আগে confirmation নেয় **********
  const confirmDialog = (
    <ConfirmDialog
      open={Boolean(deleteTarget)}
      onOpenChange={(open) => {
        if (!open) {
          setDeleteTarget(null)
        }
      }}
      title={
        deleteTarget
          ? 'Delete "' + deleteTarget.fileName + '"?'
          : ''
      }
      description="The document is removed permanently from the employee's record."
      confirmText="Delete"
      destructive
      isWorking={deleteState.isLoading}
      onConfirm={confirmDelete}
    />
  )

  // ********** EMBEDDED MODE: অন্য card-এর ভিতরে Documents দেখায় **********
  if (embedded) {
    return (
      <>
        {body}
        {confirmDialog}
      </>
    )
  }

  // ********** DEFAULT MODE: আলাদা Documents card হিসেবে দেখায় **********
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Documents</CardTitle>
          <CardDescription>
            CV, certificates and employment documents. PDF, JPG or PNG,
            at most 10 MB each. Identity documents are not collected.
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent>{body}</CardContent>

      {confirmDialog}
    </Card>
  )
}
