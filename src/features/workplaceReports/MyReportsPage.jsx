// My Reports page (Employee role only): the employee's own workplace reports.
// From here the employee submits a new report or opens one to see its details.
// The backend only ever returns the logged-in employee's own reports.
import { EyeOffIcon, PlusIcon, UserRoundIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ReportFormDialog } from './ReportFormDialog'
import { StatusBadge } from './ReportStatus'
import { reportTitle } from './reportOptions'
import { useListMyReportsQuery } from './workplaceReportsApi'

// Show whether the report was identified or anonymous
function ModeBadge({ mode }) {
  if (mode === 'anonymous') {
    return (
      <Badge variant="outline">
        <EyeOffIcon className="size-3" aria-hidden="true" />
        Anonymous
      </Badge>
    )
  }
  return (
    <Badge variant="outline">
      <UserRoundIcon className="size-3" aria-hidden="true" />
      Identified
    </Badge>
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
        description="Report a workplace concern or incident directly to HR, and follow your reports here."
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
          <ul className="divide-y">
            {items.map((report) => (
              <li key={report.id}>
                <Link to={'/my-reports/' + report.id} className="flex flex-col gap-2 px-5 py-4 hover:bg-muted sm:flex-row sm:items-center sm:justify-between">
                  <span className="flex flex-col gap-1">
                    <span className="text-sm font-medium text-foreground">{reportTitle(report)}</span>
                    <span className="flex flex-wrap items-center gap-2">
                      <ModeBadge mode={report.reportingMode} />
                      {report.messages.length > 0 ? <span className="text-xs text-muted-foreground">{report.messages.length} message(s)</span> : null}
                    </span>
                  </span>
                  <StatusBadge report={report} />
                </Link>
              </li>
            ))}
          </ul>
        ) : null}

        <Pagination meta={reports.data ? reports.data.meta : null} onPageChange={setPage} isFetching={reports.isFetching} />
      </Card>

      <ReportFormDialog open={formOpen} onOpenChange={setFormOpen} report={null} />
    </>
  )
}
