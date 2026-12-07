// Workplace Reports page (HR role only): every report in one list with filters.
// Anonymous reports show the reporter as "Anonymous" (the backend never sends who).
import { EyeOffIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/ListToolbar'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableCellNote, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useListParams } from '@/hooks/useListParams'
import { StatusBadge } from './ReportStatus'
import { CATEGORIES, PRIORITIES, STATUSES, priorityBadgeVariant, priorityLabel, reportTitle } from './reportOptions'
import { useListAllReportsQuery } from './workplaceReportsApi'

// The filters start empty: show every report
const DEFAULTS = { category: '', status: '', priority: '', search: '', from: '', to: '' }

// A labelled date box for the From / To filters (the same as on Leave).
function DateFilter({ id, label, value, onChange }) {
  return (
    // Phones: label above, the input fills its column of the filter bar.
    <div className="flex min-w-0 flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-2">
      <label htmlFor={id} className="text-[13px] text-muted-foreground">
        {label}
      </label>
      <Input id={id} type="date" value={value} onChange={(event) => onChange(event.target.value)} className="w-full min-w-0 sm:w-auto" />
    </div>
  )
}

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
  // Changing this number empties the search box (used by "Clear filters")
  const [searchResetCount, setSearchResetCount] = useState(0)
  // From after To: do not load, ask HR to check the dates instead
  const rangeInvalid = Boolean(params.from && params.to && params.from > params.to)
  // Load all reports with HR's chosen filters
  const reports = useListAllReportsQuery({ ...params, limit: 10 }, { skip: rangeInvalid })

  let items = []
  if (reports.data && !rangeInvalid) {
    items = reports.data.items
  }
  const hasFilters = Boolean(params.category || params.status || params.priority || params.search || params.from || params.to)

  function clearFilters() {
    clear(['category', 'status', 'priority', 'search', 'from', 'to'])
    setSearchResetCount((count) => count + 1)
  }

  return (
    <>
      <PageHeader title="Workplace Reports" description="Concerns and incidents reported by employees. Review them, message the reporter and update the status." />

      <Card className="overflow-hidden p-0">
        {/* Search the report text, and filter by category, status, priority and submitted date */}
        <ListToolbar onClear={clearFilters} showClear={hasFilters}>
          <SearchBox key={searchResetCount} value={params.search} onChange={(value) => setParam('search', value)} placeholder="Search report text" label="Search reports" />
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
          {/* Reports submitted between From and To (both days included) */}
          <DateFilter id="report-from" label="From" value={params.from} onChange={(value) => setParam('from', value)} />
          <DateFilter id="report-to" label="To" value={params.to} onChange={(value) => setParam('to', value)} />
        </ListToolbar>

        {rangeInvalid ? <EmptyState filtered title="Check the dates" text="The From date must be on or before the To date." /> : null}
        {!rangeInvalid && reports.isLoading ? <LoadingRows /> : null}
        {!rangeInvalid && reports.isError ? <ErrorState error={reports.error} onRetry={reports.refetch} /> : null}
        {!rangeInvalid && reports.data && items.length === 0 ? (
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

        <Pagination meta={reports.data && !rangeInvalid ? reports.data.meta : null} onPageChange={(page) => setParam('page', page)} isFetching={reports.isFetching} />
      </Card>
    </>
  )
}
