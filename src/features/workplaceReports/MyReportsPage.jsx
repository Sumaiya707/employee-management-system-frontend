// My Reports page (Employee and Department Head roles only): the user's own workplace reports.
// From here the employee submits a new report or opens one to see its details.
// The backend only ever returns the logged-in user's own reports (a Department
// Head never sees their team's reports).
import { EyeOffIcon, PlusIcon, UserRoundIcon } from 'lucide-react'
import { useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ReportFormDialog } from './ReportFormDialog'
import { ReportListItem } from './ReportListItem'
import { useListMyReportsQuery } from './workplaceReportsApi'

// Show whether the report was identified or anonymous
function ModeText({ mode }) {
  if (mode === 'anonymous') {
    return (
      <span className="inline-flex items-center gap-1">
        <EyeOffIcon className="size-3.5" aria-hidden="true" />
        Anonymous
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1">
      <UserRoundIcon className="size-3.5" aria-hidden="true" />
      Identified
    </span>
  )
}

export default function MyReportsPage() {
  const [page, setPage] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  // Load reports belonging to the logged-in employee
  const reports = useListMyReportsQuery({ page: page, limit: 10 })

  let items = []
  if (reports.data) {
    items = reports.data.items
  }

  return (
    <>
      <PageHeader
        title="My Reports"
        description="Tell HR about a workplace concern, with your name or anonymously, and follow what happens next."
        actions={
          <Button onClick={() => setFormOpen(true)}>
            <PlusIcon aria-hidden="true" />
            Report a concern
          </Button>
        }
      />

      <Card className="overflow-hidden p-0">
        {reports.isLoading ? <LoadingRows /> : null}
        {reports.isError ? <ErrorState error={reports.error} onRetry={reports.refetch} /> : null}
        {reports.data && items.length === 0 ? (
          <EmptyState
            title="You have not reported anything yet"
            text="If something at work worries you, you can report it to HR, with your name or anonymously."
            action={<Button onClick={() => setFormOpen(true)}>Report a concern</Button>}
          />
        ) : null}

        {items.length > 0 ? (
          <>
            <div className="flex items-center gap-3 border-b border-border bg-muted px-4 py-2.5 text-xs font-bold tracking-[0.06em] text-foreground uppercase sm:gap-4 sm:px-5">
              <span className="size-9 shrink-0" aria-hidden="true" />
              <div className="flex min-w-0 flex-1 items-center justify-between gap-6">
                <span className="min-w-0 flex-1">Report</span>
                <span className="shrink-0 text-right">Status</span>
              </div>
              <span className="w-12 shrink-0 text-right">Action</span>
            </div>
            <ul className="divide-y">
              {items.map((report) => (
                <ReportListItem key={report.id} report={report} to={'/my-reports/' + report.id} priority={null} extra={<ModeText mode={report.reportingMode} />} />
              ))}
            </ul>
          </>
        ) : null}

        <Pagination meta={reports.data ? reports.data.meta : null} onPageChange={setPage} isFetching={reports.isFetching} />
      </Card>

      <ReportFormDialog open={formOpen} onOpenChange={setFormOpen} report={null} />
    </>
  )
}
