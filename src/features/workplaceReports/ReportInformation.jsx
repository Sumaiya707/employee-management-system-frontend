// The report's details and its attachments, shown on both detail pages.
//   apiPath         '/workplace-reports/mine/<id>' (employee) or '/workplace-reports/<id>' (HR)
//   canChangeFiles  true only for the employee while the report is New
// HR can only view and download files: no add or remove buttons for HR.
import { CalendarIcon, DownloadIcon, EyeIcon, FileImageIcon, FileTextIcon, Loader2Icon, MapPinIcon, PaperclipIcon, SirenIcon, Trash2Icon, UsersIcon } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { fileSizeText } from '@/features/leave/leaveDocuments'
import { normalizeError } from '@/lib/apiError'
import { downloadReport, viewFile } from '@/lib/download'
import { formatDateTime } from '@/lib/format'
import { DOCX_TYPE, FILE_ACCEPT, MAX_FILES, categoryLabel, fileProblem, incidentWhenText } from './reportOptions'
import { CategoryIcon } from './ReportStatus'
import { useRemoveAttachmentMutation, useUploadAttachmentMutation } from './workplaceReportsApi'

// One labelled fact with an icon. An empty value shows "Not provided".
function Fact({ icon, label, children }) {
  return (
    <div className="flex min-w-0 gap-3">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground" aria-hidden="true">
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 text-sm break-words text-foreground">{children ? children : <span className="text-muted-foreground italic">Not provided</span>}</dd>
      </div>
    </div>
  )
}

// Images get a picture icon; PDF and DOCX files a page icon
function FileIcon({ contentType }) {
  if (contentType.startsWith('image/')) {
    return <FileImageIcon className="size-4" />
  }
  return <FileTextIcon className="size-4" />
}

export function ReportInformation({ report, apiPath, canChangeFiles }) {
  const fileInputRef = useRef(null)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadAttachment] = useUploadAttachmentMutation()
  const [removeAttachment] = useRemoveAttachmentMutation()

  // Describe the person involved in plain words
  let personText = 'No one named'
  if (report.personInvolved.type === 'external') {
    personText = 'Someone outside PeopleDesk: ' + report.personInvolved.description
  }

  // Open images and PDFs; DOCX files are downloaded
  async function openFile(attachment) {
    const path = apiPath + '/attachments/' + attachment.id
    try {
      if (attachment.contentType === DOCX_TYPE) {
        await downloadReport(path, { download: '1' }, attachment.fileName)
      } else {
        await viewFile(path)
      }
    } catch (error) {
      toast.error('File not opened', { description: error.message })
    }
  }

  // Save a copy of the attachment
  async function saveFile(attachment) {
    try {
      await downloadReport(apiPath + '/attachments/' + attachment.id, { download: '1' }, attachment.fileName)
    } catch (error) {
      toast.error('File not downloaded', { description: error.message })
    }
  }

  // Upload one more attachment while the report is New
  async function handleFileChosen(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) {
      return
    }
    const problem = fileProblem(file)
    if (problem) {
      toast.error('File not added', { description: problem })
      return
    }
    setIsUploading(true)
    try {
      await uploadAttachment({ reportId: report.id, file: file }).unwrap()
      toast.success('File added')
    } catch (error) {
      toast.error('File not added', { description: normalizeError(error).message })
    }
    setIsUploading(false)
  }

  // Remove an attachment while the report is New
  async function handleRemove(attachment) {
    try {
      await removeAttachment({ reportId: report.id, attachmentId: attachment.id }).unwrap()
      toast.success('File removed')
    } catch (error) {
      toast.error('File not removed', { description: normalizeError(error).message })
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Report details</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        {/* The facts: two columns on wider screens, one on phones */}
        <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
          <Fact icon={<CategoryIcon category={report.category} className="size-4" />} label="Category">
            {categoryLabel(report.category)}
          </Fact>
          <Fact icon={<CalendarIcon className="size-4" />} label="When it happened">
            {incidentWhenText(report)}
          </Fact>
          <Fact icon={<MapPinIcon className="size-4" />} label="Location">
            {report.incidentLocation}
          </Fact>
          <Fact icon={<SirenIcon className="size-4" />} label="Immediate danger">
            {report.immediateDanger ? <span className="font-medium text-danger">Yes, someone may be in danger</span> : 'No'}
          </Fact>
          <div className="sm:col-span-2">
            <Fact icon={<UsersIcon className="size-4" />} label="Person involved">
              {personText}
            </Fact>
          </div>
        </dl>

        {/* What happened, in the reporter's own words */}
        <div className="border-t pt-5">
          <h3 className="text-xs text-muted-foreground">Description</h3>
          <p className="mt-1.5 text-sm leading-relaxed break-words whitespace-pre-line text-foreground">{report.description}</p>
          {report.editedAt ? <p className="mt-2 text-xs text-muted-foreground">Edited by the reporter on {formatDateTime(report.editedAt)}</p> : null}
        </div>

        <div className="flex flex-col gap-3 border-t pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-medium">
              Attachments <span className="font-normal text-muted-foreground">({report.attachments.length})</span>
            </h3>
            {canChangeFiles ? (
              <>
                <input ref={fileInputRef} type="file" accept={FILE_ACCEPT} className="hidden" onChange={handleFileChosen} />
                <Button variant="outline" size="sm" disabled={isUploading || report.attachments.length >= MAX_FILES} onClick={() => fileInputRef.current.click()}>
                  {isUploading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <PaperclipIcon aria-hidden="true" />}
                  Add file
                </Button>
              </>
            ) : null}
          </div>

          {report.attachments.length === 0 ? (
            <p className="flex items-center gap-2 rounded-md border border-dashed px-3 py-3 text-sm text-muted-foreground">
              <PaperclipIcon className="size-4" aria-hidden="true" />
              No files were attached.
            </p>
          ) : null}

          {report.attachments.length > 0 ? (
            <ul className="grid gap-2 md:grid-cols-2">
              {report.attachments.map((attachment) => (
                <li key={attachment.id} className="flex min-w-0 items-center gap-3 rounded-md border px-3 py-2">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground" aria-hidden="true">
                    <FileIcon contentType={attachment.contentType} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm" title={attachment.fileName}>
                      {attachment.fileName}
                    </span>
                    <span className="block text-xs text-muted-foreground">{fileSizeText(attachment.size)}</span>
                  </span>
                  <span className="flex shrink-0 gap-0.5">
                    <Button variant="ghost" size="icon-sm" onClick={() => openFile(attachment)} aria-label={'View ' + attachment.fileName} title="View">
                      <EyeIcon aria-hidden="true" />
                    </Button>
                    <Button variant="ghost" size="icon-sm" onClick={() => saveFile(attachment)} aria-label={'Download ' + attachment.fileName} title="Download">
                      <DownloadIcon aria-hidden="true" />
                    </Button>
                    {canChangeFiles ? (
                      <Button variant="ghost" size="icon-sm" className="text-danger" onClick={() => handleRemove(attachment)} aria-label={'Remove ' + attachment.fileName} title="Remove">
                        <Trash2Icon aria-hidden="true" />
                      </Button>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}
