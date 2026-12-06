// One of the employee's own reports: details, files, status history and messages.
// Edit and Delete are shown only while the status is New.
import { ArrowLeftIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { PageHeader } from '@/components/PageHeader'
import { ErrorState, LoadingBlock } from '@/components/QueryState'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { normalizeError } from '@/lib/apiError'
import { ReportFormDialog } from './ReportFormDialog'
import { ReportInformation } from './ReportInformation'
import { ReportMessages } from './ReportMessages'
import { StatusBadge, StatusTimeline } from './ReportStatus'
import { reportTitle } from './reportOptions'
import { useDeleteMyReportMutation, useGetMyReportQuery } from './workplaceReportsApi'

// Reload every 30 seconds to show new HR messages
const REFRESH_EVERY_MS = 30000

function BackLink() {
  return (
    <Link to="/my-reports" className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground">
      <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
      My Reports
    </Link>
  )
}

export default function MyReportDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  // Display complete information about the selected report
  const reportQuery = useGetMyReportQuery(id, { pollingInterval: REFRESH_EVERY_MS })
  const [deleteMyReport, deleteState] = useDeleteMyReportMutation()
  const [editOpen, setEditOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  // Allow report deletion only while status is New
  async function handleDelete() {
    try {
      await deleteMyReport(id).unwrap()
      toast.success('Your report was deleted')
      navigate('/my-reports')
    } catch (error) {
      toast.error('Report not deleted', { description: normalizeError(error).message })
      setConfirmOpen(false)
    }
  }

  if (reportQuery.isLoading) {
    return <LoadingBlock />
  }
  if (reportQuery.isError) {
    return (
      <>
        <BackLink />
        <ErrorState error={reportQuery.error} onRetry={reportQuery.refetch} />
      </>
    )
  }

  const report = reportQuery.data
  // Prevent editing after HR starts reviewing the report
  const canEdit = report.canEdit

  let modeText = 'Identified: HR can see your name.'
  if (report.reportingMode === 'anonymous') {
    modeText = 'Anonymous: HR cannot see your name.'
  }

  return (
    <>
      <PageHeader
        title={reportTitle(report)}
        description={modeText}
        actions={
          canEdit ? (
            <>
              <Button variant="outline" onClick={() => setEditOpen(true)}>
                <PencilIcon aria-hidden="true" />
                Edit
              </Button>
              <Button variant="destructive-outline" onClick={() => setConfirmOpen(true)}>
                <Trash2Icon aria-hidden="true" />
                Delete
              </Button>
            </>
          ) : null
        }
      >
        <BackLink />
      </PageHeader>

      {!canEdit ? (
        <Alert variant="neutral" className="mb-4">
          HR has started handling this report, so it can no longer be edited or deleted. You can still read it and message HR until it is resolved.
        </Alert>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <ReportInformation report={report} apiPath={'/workplace-reports/mine/' + report.id} canChangeFiles={canEdit} />
          <ReportMessages report={report} viewer="employee" />
        </div>
        <Card className="self-start">
          <CardHeader>
            <CardTitle>Status</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <StatusBadge report={report} />
            <StatusTimeline report={report} />
          </CardContent>
        </Card>
      </div>

      <ReportFormDialog open={editOpen} onOpenChange={setEditOpen} report={report} />
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this report?"
        description="The report, its files and its messages are deleted for good. This cannot be undone."
        confirmText="Delete report"
        destructive
        isWorking={deleteState.isLoading}
        onConfirm={handleDelete}
      />
    </>
  )
}
