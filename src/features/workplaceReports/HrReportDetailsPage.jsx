// HR's view of one workplace report: reporter, details, files, status, priority
// and messages. HR cannot change the employee's original details or files.
import { EyeOffIcon, Loader2Icon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ErrorState, LoadingBlock } from '@/components/QueryState'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { NativeSelect } from '@/components/ui/input'
import { normalizeError } from '@/lib/apiError'
import { ReportHeader, BackLink } from './ReportHeader'
import { ReportInformation } from './ReportInformation'
import { ReportMessages } from './ReportMessages'
import { ReportProgress } from './ReportStatus'
import { PRIORITIES } from './reportOptions'
import { useChangeReportPriorityMutation, useChangeReportStatusMutation, useDeleteReportAsHrMutation, useGetReportForHrQuery } from './workplaceReportsApi'

// Reload every 30 seconds to show new employee messages
const REFRESH_EVERY_MS = 30000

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

// The reporter: name, employee code and department, or "Anonymous".
// The backend sends only "Anonymous" for anonymous reports; nothing else exists to show.
function ReporterDetails({ reporter }) {
  if (reporter.isAnonymous) {
    return (
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground" aria-hidden="true">
          <EyeOffIcon className="size-4" />
        </span>
        <div className="text-sm">
          <p className="font-medium">Anonymous</p>
          <p className="text-xs text-muted-foreground">The reporter chose not to share their name.</p>
        </div>
      </div>
    )
  }

  let details = reporter.employeeCode || 'No employee code'
  if (reporter.department) {
    details = details + ' · ' + reporter.department
  }
  return (
    <div className="flex items-start gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent-soft-foreground" aria-hidden="true">
        {reporter.name.slice(0, 1).toUpperCase()}
      </span>
      <div className="min-w-0 text-sm">
        <p className="font-medium break-words">{reporter.name}</p>
        <p className="text-xs text-muted-foreground">{details}</p>
      </div>
    </div>
  )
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
        <BackLink to="/workplace-reports" text="Workplace Reports" />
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

  return (
    <>
      <ReportHeader
        report={report}
        backTo="/workplace-reports"
        backText="Workplace Reports"
        priority={report.priority}
        actions={
          <Button variant="destructive-outline" onClick={() => setDeleteConfirmOpen(true)}>
            <Trash2Icon aria-hidden="true" />
            Delete
          </Button>
        }
      />

      {report.immediateDanger && !isResolved ? (
        <Alert variant="danger" className="mb-4">
          The employee said someone may be in immediate danger. Please act quickly.
        </Alert>
      ) : null}

      <div className="grid items-start gap-4 lg:grid-cols-3">
        {/* Phones and tablets: the review panel comes first; desktop: on the right */}
        <Card className="lg:order-2">
          <CardHeader>
            <CardTitle>Review</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {/* Show only the next allowed status step */}
            <div className="flex flex-col gap-2">
              {nextStep ? (
                <Button onClick={() => setStatusConfirmOpen(true)} disabled={statusState.isLoading}>
                  {statusState.isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
                  {nextStep.buttonText}
                </Button>
              ) : (
                <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">This report is resolved and cannot be reopened.</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="priority" className="text-xs font-medium text-muted-foreground">
                Priority <span className="font-normal">(only HR sees this)</span>
              </label>
              <NativeSelect id="priority" value={report.priority} onChange={handlePriorityChange} disabled={isResolved || priorityState.isLoading}>
                {PRIORITIES.map((priority) => (
                  <option key={priority.value} value={priority.value}>
                    {priority.label}
                  </option>
                ))}
              </NativeSelect>
            </div>

            <div className="border-t pt-5">
              <h3 className="mb-3 text-xs font-medium text-muted-foreground">Progress</h3>
              <ReportProgress report={report} />
            </div>

            <div className="border-t pt-5">
              <h3 className="mb-3 text-xs font-medium text-muted-foreground">Reporter</h3>
              <ReporterDetails reporter={report.reporter} />
            </div>
          </CardContent>
        </Card>

        <div className="flex min-w-0 flex-col gap-4 lg:order-1 lg:col-span-2">
          <ReportInformation report={report} apiPath={'/workplace-reports/' + report.id} canChangeFiles={false} />
          <ReportMessages report={report} viewer="hr" />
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
