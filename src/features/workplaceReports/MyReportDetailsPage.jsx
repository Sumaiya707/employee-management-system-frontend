// One of the employee's own reports: details, files, status history and messages.
// Edit and Delete are shown only while the status is New.
import { EyeOffIcon, PencilIcon, Trash2Icon, UserRoundIcon } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ErrorState, LoadingBlock } from '@/components/QueryState'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { normalizeError } from '@/lib/apiError'
import { ReportFormDialog } from './ReportFormDialog'
import { BackLink, ReportHeader } from './ReportHeader'
import { ReportInformation } from './ReportInformation'
import { ReportMessages } from './ReportMessages'
import { ReportProgress } from './ReportStatus'
import { useDeleteMyReportMutation, useGetMyReportQuery } from './workplaceReportsApi'

// Reload every 30 seconds to show new HR messages
const REFRESH_EVERY_MS = 30000

// How the employee sent the report: with their name or anonymously
function ReportingMode({ mode }) {
  if (mode === 'anonymous') {
    return (
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground" aria-hidden="true">
          <EyeOffIcon className="size-4" />
        </span>
        <div className="text-sm">
          <p className="font-medium">Anonymous</p>
          <p className="text-xs text-muted-foreground">HR cannot see your name.</p>
        </div>
      </div>
    )
  }
  return (
    <div className="flex items-start gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-soft-foreground" aria-hidden="true">
        <UserRoundIcon className="size-4" />
      </span>
      <div className="text-sm">
        <p className="font-medium">Identified</p>
        <p className="text-xs text-muted-foreground">HR can see your name.</p>
      </div>
    </div>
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
        <BackLink to="/my-reports" text="My Reports" />
        <ErrorState error={reportQuery.error} onRetry={reportQuery.refetch} />
      </>
    )
  }

  const report = reportQuery.data
  // Prevent editing after HR starts reviewing the report
  const canEdit = report.canEdit

  return (
    <>
      <ReportHeader
        report={report}
        backTo="/my-reports"
        backText="My Reports"
        priority={null}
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
      />

      {!canEdit ? (
        <Alert variant="neutral" className="mb-4">
          HR has started handling this report, so it can no longer be edited or deleted. You can still read it and message HR until it is resolved.
        </Alert>
      ) : null}

      <div className="grid items-start gap-4 lg:grid-cols-3">
        {/* Phones and tablets: progress comes first; desktop: on the right */}
        <Card className="lg:order-2">
          <CardHeader>
            <CardTitle>Progress</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <ReportProgress report={report} />
            <div className="border-t pt-5">
              <h3 className="mb-3 text-xs font-medium text-muted-foreground">Sent as</h3>
              <ReportingMode mode={report.reportingMode} />
            </div>
          </CardContent>
        </Card>

        <div className="flex min-w-0 flex-col gap-4 lg:order-1 lg:col-span-2">
          <ReportInformation report={report} apiPath={'/workplace-reports/mine/' + report.id} canChangeFiles={canEdit} />
          <ReportMessages report={report} viewer="employee" />
        </div>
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
