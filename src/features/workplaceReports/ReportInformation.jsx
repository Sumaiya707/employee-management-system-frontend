// The report's details and its attachments, shown on both detail pages.
//   apiPath         '/workplace-reports/mine/<id>' (employee) or '/workplace-reports/<id>' (HR)
//   canChangeFiles  true only for the employee while the report is New
// HR can only view and download files: no add or remove buttons for HR.
import { DownloadIcon, EyeIcon, FileTextIcon, Loader2Icon, PaperclipIcon, Trash2Icon } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { DetailList } from '@/components/DetailList'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { fileSizeText } from '@/features/leave/leaveDocuments'
import { normalizeError } from '@/lib/apiError'
import { downloadReport, viewFile } from '@/lib/download'
import { DOCX_TYPE, FILE_ACCEPT, MAX_FILES, categoryLabel, fileProblem, incidentWhenText } from './reportOptions'
import { useRemoveAttachmentMutation, useUploadAttachmentMutation } from './workplaceReportsApi'

export function ReportInformation({ report, apiPath, canChangeFiles }) {
  const fileInputRef = useRef(null)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadAttachment] = useUploadAttachmentMutation()
  const [removeAttachment] = useRemoveAttachmentMutation()

  // Describe the person involved in plain words
  let personText = 'None'
  if (report.personInvolved.type === 'external') {
    personText = 'Someone outside PeopleDesk: ' + report.personInvolved.description
  }

  let dangerText = 'No'
  if (report.immediateDanger) {
    dangerText = 'Yes'
  }

  const details = [
    { label: 'Category', value: categoryLabel(report.category) },
    { label: 'When', value: incidentWhenText(report) },
    { label: 'Location', value: report.incidentLocation },
    { label: 'Immediate danger', value: dangerText },
    { label: 'Person involved', value: personText, wide: true },
    { label: 'Description', value: <span className="whitespace-pre-line">{report.description}</span>, wide: true },
  ]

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
        <DetailList items={details} />

        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">Attachments ({report.attachments.length})</p>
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

          {report.attachments.length === 0 ? <p className="text-sm text-muted-foreground">No files were attached.</p> : null}

          <ul className="flex flex-col gap-2">
            {report.attachments.map((attachment) => (
              <li key={attachment.id} className="flex flex-wrap items-center gap-3 rounded-md border px-3 py-2">
                <FileTextIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate text-sm">{attachment.fileName}</span>
                <span className="text-xs text-muted-foreground">{fileSizeText(attachment.size)}</span>
                <span className="flex gap-1">
                  <Button variant="ghost" size="icon-sm" onClick={() => openFile(attachment)} aria-label={'View ' + attachment.fileName}>
                    <EyeIcon aria-hidden="true" />
                  </Button>
                  <Button variant="ghost" size="icon-sm" onClick={() => saveFile(attachment)} aria-label={'Download ' + attachment.fileName}>
                    <DownloadIcon aria-hidden="true" />
                  </Button>
                  {canChangeFiles ? (
                    <Button variant="ghost" size="icon-sm" className="text-danger" onClick={() => handleRemove(attachment)} aria-label={'Remove ' + attachment.fileName}>
                      <Trash2Icon aria-hidden="true" />
                    </Button>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  )
}
