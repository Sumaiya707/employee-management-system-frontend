// HR's view of one workplace report: reporter, details, files, status, priority
// and messages. HR cannot change the employee's original details or files.
import { ArrowLeftIcon, EyeOffIcon, Loader2Icon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { PageHeader } from '@/components/PageHeader'
import { ErrorState, LoadingBlock } from '@/components/QueryState'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { NativeSelect } from '@/components/ui/input'
import { normalizeError } from '@/lib/apiError'
import { formatDateTime } from '@/lib/format'
import { ReportInformation } from './ReportInformation'
import { ReportMessages } from './ReportMessages'
import { StatusBadge, StatusTimeline } from './ReportStatus'
import { PRIORITIES, reportTitle } from './reportOptions'
import { useChangeReportPriorityMutation, useChangeReportStatusMutation, useDeleteReportAsHrMutation, useGetReportForHrQuery } from './workplaceReportsApi'

// Reload every 30 seconds to show new employee messages
const REFRESH_EVERY_MS = 30000

function BackLink() {
  return (
    <Link to="/workplace-reports" className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground">
      <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
      Workplace Reports
    </Link>
  )
}

// Find the only allowed next status for HR
// New -> Under Review -> Resolved; Resolved is final.
function nextStatusStep(status) {
  if (status === 'new') {
    return { status: 'under_review', buttonText: 'Start review', question: 'Start reviewing this report?' }
  }
  if (status === 'under_review') {
    return { status: 'resolved', buttonText: 'Mark as resolved', question: 'Mark this report as resolved?' }
  }
  return null
}

export default function HrReportDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  // Load one report for HR review
  const reportQuery = useGetReportForHrQuery(id, { pollingInterval: REFRESH_EVERY_MS })
  const [changeStatus, statusState] = useChangeReportStatusMutation()
  const [changePriority, priorityState] = useChangeReportPriorityMutation()
  const [deleteReport, deleteState] = useDeleteReportAsHrMutation()
  const [statusConfirmOpen, setStatusConfirmOpen] = useState(false)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)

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
  const nextStep = nextStatusStep(report.status)
  const isResolved = report.status === 'resolved'

  // Update report status through HR controls
  async function handleStatusChange() {
    try {
      await changeStatus({ id: report.id, status: nextStep.status }).unwrap()
      toast.success('Status updated', { description: 'The employee was notified.' })
    } catch (error) {
      toast.error('Status not updated', { description: normalizeError(error).message })
    }
    setStatusConfirmOpen(false)
  }

  // Change the report priority chosen by HR
  async function handlePriorityChange(event) {
    try {
      await changePriority({ id: report.id, priority: event.target.value }).unwrap()
      toast.success('Priority updated')
    } catch (error) {
      toast.error('Priority not updated', { description: normalizeError(error).message })
    }
  }

  // Permanently delete the report and its files
  async function handleDelete() {
    try {
      await deleteReport(report.id).unwrap()
      toast.success('Report deleted')
      navigate('/workplace-reports')
    } catch (error) {
      toast.error('Report not deleted', { description: normalizeError(error).message })
      setDeleteConfirmOpen(false)
    }
  }

  // Hide reporter identity for anonymous submissions
  // The backend sends only "Anonymous"; nothing else exists to show.
  let reporterBlock = (
    <p className="flex items-center gap-2 text-sm">
      <EyeOffIcon className="size-4 text-muted-foreground" aria-hidden="true" />
      Anonymous
    </p>
  )
  if (!report.reporter.isAnonymous) {
    reporterBlock = (
      <div className="text-sm">
        <p className="font-medium">{report.reporter.name}</p>
        <p className="text-muted-foreground">
          {report.reporter.employeeCode || '—'}
          {report.reporter.department ? ' · ' + report.reporter.department : ''}
        </p>
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title={reportTitle(report)}
        description={report.editedAt ? 'Edited by the reporter on ' + formatDateTime(report.editedAt) : 'Submitted by an employee'}
        actions={
          <Button variant="destructive-outline" onClick={() => setDeleteConfirmOpen(true)}>
            <Trash2Icon aria-hidden="true" />
            Delete
          </Button>
        }
      >
        <BackLink />
      </PageHeader>

      {report.immediateDanger && !isResolved ? (
        <Alert variant="danger" className="mb-4">
          The employee said someone may be in immediate danger. Please act quickly.
        </Alert>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <ReportInformation report={report} apiPath={'/workplace-reports/' + report.id} canChangeFiles={false} />
          <ReportMessages report={report} viewer="hr" />
        </div>

        <div className="flex flex-col gap-4 self-start">
          <Card>
            <CardHeader>
              <CardTitle>Reporter</CardTitle>
            </CardHeader>
            <CardContent>{reporterBlock}</CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Status and priority</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <StatusBadge report={report} />

              {/* Show only the next allowed status step */}
              {nextStep ? (
                <Button onClick={() => setStatusConfirmOpen(true)} disabled={statusState.isLoading}>
                  {statusState.isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
                  {nextStep.buttonText}
                </Button>
              ) : (
                <p className="text-xs text-muted-foreground">This report is resolved and cannot be reopened.</p>
              )}

              <div className="flex flex-col gap-1.5">
                <label htmlFor="priority" className="text-xs text-muted-foreground">
                  Priority (only HR sees this)
                </label>
                <NativeSelect id="priority" value={report.priority} onChange={handlePriorityChange} disabled={isResolved || priorityState.isLoading}>
                  {PRIORITIES.map((priority) => (
                    <option key={priority.value} value={priority.value}>
                      {priority.label}
                    </option>
                  ))}
                </NativeSelect>
              </div>

              <StatusTimeline report={report} />
            </CardContent>
          </Card>
        </div>
      </div>

      {nextStep ? (
        <ConfirmDialog
          open={statusConfirmOpen}
          onOpenChange={setStatusConfirmOpen}
          title={nextStep.question}
          description={
            nextStep.status === 'resolved'
              ? 'A resolved report becomes read-only: no more changes or messages, and it cannot be reopened.'
              : 'The employee can no longer edit or delete the report. You can still exchange messages.'
          }
          confirmText={nextStep.buttonText}
          isWorking={statusState.isLoading}
          onConfirm={handleStatusChange}
        />
      ) : null}

      <ConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title="Delete this report?"
        description="The report, its files and its messages are deleted for good. The employee is not notified. This cannot be undone."
        confirmText="Delete report"
        destructive
        isWorking={deleteState.isLoading}
        onConfirm={handleDelete}
      />
    </>
  )
}
