// Workplace Reports page (HR role only): every report in one list with filters.
// Anonymous reports show the reporter as "Anonymous" (the backend never sends who).
import { ChevronRightIcon, EyeOffIcon, SlidersHorizontalIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/ListToolbar'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { SegmentedTabs } from '@/components/ui/tabs'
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

// One report; the whole row opens it.
function ReportRow({ report }) {
  return (
    <li>
      <Link
        to={'/workplace-reports/' + report.id}
        className="flex items-center gap-4 px-4 py-4 transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset sm:px-5"
      >
        <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <span className="min-w-0 text-sm">
            <span className="block font-medium">{reportTitle(report)}</span>
            <span className="block text-[13px]">
              <ReporterText reporter={report.reporter} />
            </span>
          </span>
          <span className="flex flex-wrap items-center gap-2">
            {/* Priorities are only Urgent, High or Medium. */}
            <Badge variant={priorityBadgeVariant(report.priority)}>{priorityLabel(report.priority)} priority</Badge>
            <StatusBadge report={report} />
          </span>
        </span>
        <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </Link>
    </li>
  )
}

export default function WorkplaceReportsPage() {
  // Filters are kept in the address bar, so Back keeps them
  const { params, setParam, clear } = useListParams(DEFAULTS)
  // Changing this number empties the search box (used by "Clear filters")
  const [searchResetCount, setSearchResetCount] = useState(0)
  // Priority and dates are behind "More filters".
  const [showMore, setShowMore] = useState(params.priority !== '' || params.from !== '' || params.to !== '')
  // From after To: do not load, ask HR to check the dates instead
  const rangeInvalid = Boolean(params.from && params.to && params.from > params.to)
  // Load all reports with HR's chosen filters
  const reports = useListAllReportsQuery({ ...params, limit: 10 }, { skip: rangeInvalid })

  let items = []
  if (reports.data && !rangeInvalid) {
    items = reports.data.items
  }
  const hasFilters = Boolean(params.category || params.priority || params.search || params.from || params.to)

  function clearFilters() {
    clear(['category', 'priority', 'search', 'from', 'to'])
    setSearchResetCount((count) => count + 1)
  }

  return (
    <>
      <PageHeader title="Workplace Reports" description="Concerns reported by employees. Open one to review it, message the reporter and update its status." />

      <SegmentedTabs label="Status" className="mb-4" options={[{ value: '', label: 'All' }, ...STATUSES]} value={params.status} onChange={(value) => setParam('status', value)} />

      <Card>
        {/* Search the report text, and filter by category, priority and submitted date */}
        <ListToolbar onClear={clearFilters} showClear={hasFilters}>
          <SearchBox key={searchResetCount} value={params.search} onChange={(value) => setParam('search', value)} placeholder="Search report text" label="Search reports" />
          <FilterSelect
            id="report-category"
            label="Category"
            value={params.category}
            onChange={(value) => setParam('category', value)}
            options={[{ value: '', label: 'All categories' }, ...CATEGORIES]}
          />
          <Button variant="ghost" aria-expanded={showMore} onClick={() => setShowMore(!showMore)}>
            <SlidersHorizontalIcon aria-hidden="true" />
            {showMore ? 'Fewer filters' : 'More filters'}
          </Button>
          {showMore ? (
            <>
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
            </>
          ) : null}
        </ListToolbar>

        {rangeInvalid ? <EmptyState filtered title="Check the dates" text="The From date must be on or before the To date." /> : null}
        {!rangeInvalid && reports.isLoading ? <LoadingRows /> : null}
        {!rangeInvalid && reports.isError ? <ErrorState error={reports.error} onRetry={reports.refetch} /> : null}
        {!rangeInvalid && reports.data && items.length === 0 ? (
          <EmptyState filtered={hasFilters} title={hasFilters || params.status ? 'No matching reports' : 'No reports yet'} text={hasFilters || params.status ? 'Try another status or different filters.' : 'New workplace reports appear here.'} />
        ) : null}

        {items.length > 0 ? (
          <ul className={reports.isFetching ? 'divide-y opacity-60' : 'divide-y'}>
            {items.map((report) => (
              <ReportRow key={report.id} report={report} />
            ))}
          </ul>
        ) : null}

        <Pagination meta={reports.data && !rangeInvalid ? reports.data.meta : null} onPageChange={(page) => setParam('page', page)} isFetching={reports.isFetching} />
      </Card>
    </>
  )
}
