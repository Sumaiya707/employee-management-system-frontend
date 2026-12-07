// Workplace Reports page (HR role only): every report in one list with filters.
// Anonymous reports show the reporter as "Anonymous" (the backend never sends who).
import { EyeOffIcon } from 'lucide-react'
import { Link } from 'react-router'
import { FilterSelect, ListToolbar } from '@/components/ListToolbar'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableCellNote, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useListParams } from '@/hooks/useListParams'
import { StatusBadge } from './ReportStatus'
import { CATEGORIES, PRIORITIES, STATUSES, priorityBadgeVariant, priorityLabel, reportTitle } from './reportOptions'
import { useListAllReportsQuery } from './workplaceReportsApi'

// The filters start empty: show every report
const DEFAULTS = { category: '', status: '', priority: '' }

// Show the reporter's name, or "Anonymous"
function ReporterText({ reporter }) {
  if (reporter.isAnonymous) {
    return (
      <span className="inline-flex items-center gap-1.5 text-muted-foreground">
        <EyeOffIcon className="size-3.5" aria-hidden="true" />
        Anonymous
      </span>
    )
  }
  return (
    <span>
      {reporter.name}
      {reporter.employeeCode ? <span className="text-muted-foreground"> · {reporter.employeeCode}</span> : null}
    </span>
  )
}

export default function WorkplaceReportsPage() {
  // Filters are kept in the address bar, so Back keeps them
  const { params, setParam, clear } = useListParams(DEFAULTS)
  // Load all reports with HR's chosen filters
  const reports = useListAllReportsQuery({ ...params, limit: 10 })

  let items = []
  if (reports.data) {
    items = reports.data.items
  }
  const hasFilters = Boolean(params.category || params.status || params.priority)

  return (
    <>
      <PageHeader title="Workplace Reports" description="Concerns and incidents reported by employees. Review them, message the reporter and update the status." />

      <Card className="overflow-hidden p-0">
        {/* Filter reports by category, status and priority */}
        <ListToolbar onClear={() => clear(['category', 'status', 'priority'])} showClear={hasFilters}>
          <FilterSelect
            id="report-category"
            label="Category"
            value={params.category}
            onChange={(value) => setParam('category', value)}
            options={[{ value: '', label: 'All categories' }, ...CATEGORIES]}
          />
          <FilterSelect
            id="report-status"
            label="Status"
            value={params.status}
            onChange={(value) => setParam('status', value)}
            options={[{ value: '', label: 'All statuses' }, ...STATUSES]}
          />
          <FilterSelect
            id="report-priority"
            label="Priority"
            value={params.priority}
            onChange={(value) => setParam('priority', value)}
            options={[{ value: '', label: 'All priorities' }, ...PRIORITIES]}
          />
        </ListToolbar>

        {reports.isLoading ? <LoadingRows /> : null}
        {reports.isError ? <ErrorState error={reports.error} onRetry={reports.refetch} /> : null}
        {reports.data && items.length === 0 ? (
          <EmptyState filtered={hasFilters} title={hasFilters ? 'No reports match these filters' : 'No reports yet'} text="New workplace reports appear here." />
        ) : null}

        {items.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Report</TableHead>
                {/* Below 1024px Reporter and Priority move under the report title. */}
                <TableHead className="hidden lg:table-cell">Reporter</TableHead>
                <TableHead className="hidden lg:table-cell">Priority</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((report) => (
                <TableRow key={report.id}>
                  <TableCell className="whitespace-normal lg:whitespace-nowrap">
                    <Link to={'/workplace-reports/' + report.id} className="font-medium text-foreground hover:underline">
                      {reportTitle(report)}
                    </Link>
                    {/* Phones and tablets: reporter and priority. */}
                    <TableCellNote className="mt-1 flex flex-wrap items-center gap-2">
                      <ReporterText reporter={report.reporter} />
                      <Badge variant={priorityBadgeVariant(report.priority)}>{priorityLabel(report.priority)}</Badge>
                    </TableCellNote>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <ReporterText reporter={report.reporter} />
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <Badge variant={priorityBadgeVariant(report.priority)}>{priorityLabel(report.priority)}</Badge>
                  </TableCell>
                  <TableCell>
                    <StatusBadge report={report} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : null}

        <Pagination meta={reports.data ? reports.data.meta : null} onPageChange={(page) => setParam('page', page)} isFetching={reports.isFetching} />
      </Card>
    </>
  )
}
