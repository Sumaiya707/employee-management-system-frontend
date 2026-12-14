import { ChevronRightIcon, PlusIcon, SlidersHorizontalIcon } from 'lucide-react'
import { useState } from 'react'
import { ExportButtons } from '@/components/ExportButtons'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/ListToolbar'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { LeaveStatusBadge } from '@/components/StatusBadges'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, NativeSelect } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableCellNote, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { SegmentedTabs } from '@/components/ui/tabs'
import { useSession } from '@/features/auth/useSession'
import { useListDepartmentsQuery } from '@/features/departments/departmentsApi'
import { useListEmployeesQuery } from '@/features/employees/employeesApi'
import { useListActiveLeaveTypesQuery } from '@/features/leaveTypes/leaveTypesApi'
import { useOwnEmployee } from '@/features/profile/useOwnEmployee'
import { useListParams } from '@/hooks/useListParams'
import { LEAVE_STATUS_LABELS, formatDate, fullName } from '@/lib/format'
import { LeaveDetailsDialog } from './LeaveDetailsDialog'
import { LeaveInbox } from './LeaveInbox'
import { LeaveRequestDialog } from './LeaveRequestDialog'
import { MyLeaveList } from './MyLeaveList'
import { MyLeaveSummary } from './MyLeaveSummary'
import { useListLeavesQuery } from './leaveApi'

const DEFAULTS = { status: '', search: '', from: '', to: '', employeeId: '', departmentId: '', leaveType: '', sort: '-createdAt' }

// A labelled date box for the From / To filters (the same as on Attendance).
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

// The status tabs above the table. The value '' means "all statuses".
const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'pending', label: LEAVE_STATUS_LABELS.pending },
  { value: 'approved', label: LEAVE_STATUS_LABELS.approved },
  { value: 'rejected', label: LEAVE_STATUS_LABELS.rejected },
  { value: 'cancelled', label: LEAVE_STATUS_LABELS.cancelled },
]

// One row of the leave table (organisation or team view; My Leave uses MyLeaveList).
// Clicking the row or its button opens the details.
//   canReview  the user may approve / reject, so pending requests say "Review"
//   isOwn      a head's own request in the team list: marked "You"
//   onOpen     opens the details dialog for this request
function LeaveRow({ leave, canReview, isOwn, onOpen }) {
  let buttonText = 'View'
  if (canReview && leave.status === 'pending') {
    buttonText = 'Review'
  }

  return (
    <TableRow className="cursor-pointer" onClick={onOpen}>
      <TableCell>
        <span className="font-medium">{fullName(leave.employee)}</span>
        {isOwn ? (
          <Badge variant="outline" className="ml-2">
            You
          </Badge>
        ) : null}
        <span className="block text-xs text-muted-foreground">#{leave.employee ? leave.employee.employeeCode : ''}</span>
        {/* Phones and tablets: the leave type goes here, to save a column. */}
        <span className="block text-xs text-muted-foreground lg:hidden">{leave.leaveTypeName}</span>
      </TableCell>
      <TableCell className="hidden lg:table-cell">{leave.leaveTypeName}</TableCell>
      {/* Phones and tablets: the end date goes on a second line. */}
      <TableCell>
        {formatDate(leave.startDate)}
        {leave.endDate !== leave.startDate ? <span className="block lg:inline">{' – ' + formatDate(leave.endDate)}</span> : null}
        {/* Phones and tablets: days and submitted date, then the status under the dates. */}
        <TableCellNote>{leave.days + (leave.days === 1 ? ' day' : ' days') + ' · Submitted ' + formatDate(leave.createdAt)}</TableCellNote>
        <span className="mt-1 block lg:hidden">
          <LeaveStatusBadge status={leave.status} />
        </span>
      </TableCell>
      <TableCell className="hidden lg:table-cell tabular-nums">{leave.days}</TableCell>
      <TableCell className="hidden lg:table-cell">
        <LeaveStatusBadge status={leave.status} />
      </TableCell>
      <TableCell className="hidden lg:table-cell text-muted-foreground">{formatDate(leave.createdAt)}</TableCell>
      <TableCell className="text-right">
        <Button
          variant="row"
          size="sm"
          onClick={(event) => {
            // Stop the click from also reaching the row (it would open the dialog twice).
            event.stopPropagation()
            onOpen()
          }}
          aria-label={'Open ' + leave.leaveTypeName + ' from ' + formatDate(leave.startDate)}
        >
          {/* Icon only on phones and tablets; the aria-label names the request. */}
          <span className="sr-only lg:not-sr-only">{buttonText}</span>
          <ChevronRightIcon aria-hidden="true" />
        </Button>
      </TableCell>
    </TableRow>
  )
}

// HR / Super Admin: the Leave Balance Report of every currently employed employee
// for the chosen year (the backend leaves out resigned and terminated employees).
function AllBalancesExport() {
  const thisYear = new Date().getFullYear()
  const [year, setYear] = useState(thisYear)

  return (
    <Card>
      {/* pb-5: this card has a header only, so it needs its own bottom space. */}
      <CardHeader className="pb-5">
        <div>
          <CardTitle>Leave balance report</CardTitle>
          <CardDescription>The leave balances of all currently employed employees for one year.</CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExportButtons path="/leaves/balances/export" params={{ allEmployees: 'true', year: year }} fileName="leave-balance-report" />
          <NativeSelect aria-label="Year" className="w-28" value={year} onChange={(event) => setYear(Number(event.target.value))}>
            <option value={thisYear - 1}>{thisYear - 1}</option>
            <option value={thisYear}>{thisYear}</option>
            <option value={thisYear + 1}>{thisYear + 1}</option>
          </NativeSelect>
        </div>
      </CardHeader>
    </Card>
  )
}

// personal = true: the page shows only the logged-in person's own leave
// (/my-leave, used by Department Heads).
export default function LeavePage({ personal = false }) {
  const { can, scope } = useSession()
  const own = useOwnEmployee()
  const { params, searchParams, setSearchParams } = useListParams(DEFAULTS)
  const [selectedId, setSelectedId] = useState(null)
  // Used as the search box key: "Clear filters" adds 1, which gives a fresh, empty box.
  const [searchResetCount, setSearchResetCount] = useState(0)
  // "More filters" starts open when one of them is in use.
  const [showMore, setShowMore] = useState(Boolean(params.from || params.to || params.departmentId || params.leaveType))

  // Who sees more than their own requests?
  //   organisation - HR / Super Admin (scope "all"): everyone's requests
  //   team         - Department Head (scope "department"): their own requests and
  //                  their current team's (the backend decides who is in the team)
  // On /my-leave both are false: only the own requests.
  const organisation = scope === 'all' && !personal
  const team = scope === 'department' && !personal
  const seesOthers = organisation || team
  const canRequest = can('leave:request') && Boolean(own.employee)
  const requestOpen = canRequest && searchParams.get('new') === '1'
  const ownEmployeeId = own.employee ? own.employee.id : null

  // The views, kept in the address bar (?view=history):
  //   "inbox"   - HR, Super Admin and Department Heads: the requests to decide
  //   "history" - every request (Employees: their own)
  //   "mine"    - only the own requests: the personal page, or HR / Super Admin
  //               with their own employee record
  const canApprove = can('leave:approve')
  const hasInbox = seesOthers && canApprove
  const viewInAddress = searchParams.get('view')
  // A link with other filters (e.g. one employee) opens the history.
  const hasFilters = Boolean(params.search || params.from || params.to || params.employeeId || params.departmentId || params.leaveType)
  const isOnlyPending = !hasFilters && (params.status === '' || params.status === 'pending')
  let view = 'history'
  if (personal) {
    view = 'mine'
  } else if (organisation && viewInAddress === 'mine' && ownEmployeeId) {
    view = 'mine'
  } else if (hasInbox && (viewInAddress === 'inbox' || (viewInAddress === null && isOnlyPending))) {
    view = 'inbox'
  }

  const viewTabs = []
  if (hasInbox) {
    viewTabs.push({ value: 'inbox', label: 'To decide' })
  }
  viewTabs.push({ value: 'history', label: 'All requests' })
  if (organisation && ownEmployeeId) {
    viewTabs.push({ value: 'mine', label: 'My leave' })
  }

  // Search and Employee: HR / Super Admin and Department Heads, on All requests.
  // Department: only HR / Super Admin.
  const showEmployeeFilter = seesOthers && view === 'history'

  // Which employee's requests to show: the chosen one (Organisation tab),
  // or always the own record on "Mine".
  let employeeIdFilter = undefined
  if (showEmployeeFilter && params.employeeId) {
    employeeIdFilter = params.employeeId
  }
  if (view === 'mine' && ownEmployeeId) {
    employeeIdFilter = ownEmployeeId
  }
  // Search and Department: only on the Organisation tab ("Mine" ignores them).
  let searchFilter = ''
  let departmentIdFilter = ''
  if (showEmployeeFilter) {
    searchFilter = params.search
  }
  if (showEmployeeFilter && organisation) {
    departmentIdFilter = params.departmentId
  }
  // The filters sent to the list and to the export.
  const peopleFilters = { employeeId: employeeIdFilter, search: searchFilter, departmentId: departmentIdFilter }

  // Sending from > to would be refused by the backend; show it here instead.
  // "Mine" must never show other people's requests, so it waits for the own id.
  const waitsForOwnId = personal && ownEmployeeId === null
  const rangeInvalid = Boolean(params.from && params.to && params.from > params.to)
  const leaves = useListLeavesQuery({ ...params, limit: 15, ...peopleFilters }, { skip: rangeInvalid || waitsForOwnId || view === 'inbox' })

  // Choices for the Employee filter: "All employees" (or "Whole team"), then every
  // employee or team member (up to 100). The backend answers a Department Head
  // with their team only.
  const employees = useListEmployeesQuery({ limit: 100, sort: 'employeeCode' }, { skip: !seesOthers })
  let allEmployeesLabel = 'All employees'
  if (team) {
    allEmployeesLabel = 'Whole team'
  }
  const employeeOptions = [{ value: '', label: allEmployeesLabel }]
  if (employees.data) {
    for (const employee of employees.data.items) {
      employeeOptions.push({ value: employee.id, label: '#' + employee.employeeCode + ' ' + fullName(employee) })
    }
  }

  // Choices for the Department filter: "All departments", then every department.
  const canViewDepartments = can('departments:view')
  const showDepartmentFilter = showEmployeeFilter && organisation && canViewDepartments
  const departments = useListDepartmentsQuery({ limit: 100, sort: 'name' }, { skip: !organisation || !canViewDepartments })
  const departmentOptions = [{ value: '', label: 'All departments' }]
  if (departments.data) {
    for (const department of departments.data.items) {
      departmentOptions.push({ value: department.id, label: department.name })
    }
  }

  // Choices for the Leave type filter: "All leave types", then every ACTIVE leave type.
  const canListLeaveTypes = can('leave:request')
  const leaveTypes = useListActiveLeaveTypesQuery(undefined, { skip: !canListLeaveTypes })
  const leaveTypeOptions = [{ value: '', label: 'All leave types' }]
  if (leaveTypes.data) {
    for (const leaveType of leaveTypes.data) {
      leaveTypeOptions.push({ value: leaveType.code, label: leaveType.name })
    }
  }

  // Sets one filter and stays on this view (without "view" in the address, removing
  // the last filter would open the first view again).
  function setFilter(key, value) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.set('view', view)
        if (value === '' || value === DEFAULTS[key]) {
          next.delete(key)
        } else {
          next.set(key, value)
        }
        // Any filter change starts again at page 1.
        if (key !== 'page') {
          next.delete('page')
        }
        return next
      },
      { replace: true },
    )
  }

  function clearFilters() {
    setSearchParams({ view: view }, { replace: true })
    setSearchResetCount((count) => count + 1)
  }

  // Is any filter in use? (Shows "Clear filters" and the "no matching" texts.)
  const employeeChosen = showEmployeeFilter && Boolean(params.employeeId)
  const otherFiltered = Boolean(params.from || params.to || params.leaveType || searchFilter || departmentIdFilter) || employeeChosen
  const filtered = Boolean(params.status) || otherFiltered

  // The text shown when the list is empty.
  let emptyTitle = 'No leave requests yet'
  let emptyText = undefined
  if (otherFiltered) {
    emptyTitle = 'No matching requests'
    emptyText = 'Try other filters or clear them.'
  } else if (params.status) {
    emptyTitle = 'No ' + LEAVE_STATUS_LABELS[params.status].toLowerCase() + ' requests'
  } else if (team) {
    emptyText = 'Requests from your team appear here.'
  } else if (canRequest) {
    emptyText = 'Requests you submit will appear here.'
  }

  // My Leave: only the own requests, with the own balance above them. Employees
  // always see this; HR and Super Admin on their "My leave" tab; Department Heads
  // on /my-leave (never on the team's page).
  const isMyLeave = !seesOthers || view === 'mine'

  // Approve / reject (leave:approve):
  //   - HR / Super Admin: any request except their own.
  //   - Department Head: only a team member's request, never their own (rule L1).
  //     The backend checks again that the request belongs to their current team,
  //     and that nobody decided it yet (the first decision counts).
  function canReviewRow(leave) {
    let isOwn = false
    if (ownEmployeeId && leave.employee && leave.employee.id === ownEmployeeId) {
      isOwn = true
    }
    if (seesOthers && canApprove && !isOwn) {
      return true
    }
    return false
  }

  // The text under the page title.
  let pageDescription = 'Request leave and follow your requests.'
  if (organisation && view !== 'mine') {
    pageDescription = 'Review and track leave requests across the organisation.'
  } else if (team) {
    pageDescription = "Decide your team's leave requests. Your own leave is under My Leave."
  }

  let pageHeading = 'My Leave'
  if (organisation && view !== 'mine') {
    pageHeading = 'Leave Requests'
  } else if (team) {
    pageHeading = 'Team Leave'
  }

  function setRequestOpen(open) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (open) next.set('new', '1')
        else next.delete('new')
        return next
      },
      { replace: true },
    )
  }

  // Look the selected request up in the current list, so the dialog shows fresh data.
  let selected = null
  if (selectedId && leaves.data) {
    selected = leaves.data.items.find((item) => item.id === selectedId) || null
  }

  // Is the selected request the logged-in employee's own request?
  // (Own requests can be cancelled but never reviewed by yourself.)
  let selectedIsOwn = false
  if (selected && ownEmployeeId && selected.employee) {
    selectedIsOwn = selected.employee.id === ownEmployeeId
  }

  return (
    <>
      <PageHeader
        title={pageHeading}
        description={pageDescription}
        actions={
          canRequest && !team ? (
            <Button onClick={() => setRequestOpen(true)}>
              <PlusIcon aria-hidden="true" />
              Request leave
            </Button>
          ) : null
        }
      />
      {/* To decide / All requests / My leave. */}
      {seesOthers && viewTabs.length > 1 ? (
        <SegmentedTabs label="Leave view" options={viewTabs} value={view} onChange={(value) => setSearchParams({ view: value }, { replace: true })} className="mb-4" />
      ) : null}
      {/* My leave: a short summary first, then the requests. */}
      {isMyLeave ? <MyLeaveSummary employeeId={ownEmployeeId} /> : null}
      {view === 'inbox' ? <LeaveInbox ownEmployeeId={ownEmployeeId} /> : null}
      {view !== 'inbox' ? (
        <Card>
          {isMyLeave ? (
            <CardHeader>
              <CardTitle>My Leave Requests</CardTitle>
            </CardHeader>
          ) : null}
          <ListToolbar onClear={clearFilters} showClear={filtered}>
            <SegmentedTabs label="Filter by status" size="sm" className="col-span-2" options={STATUS_TABS} value={params.status} onChange={(value) => setFilter('status', value)} />
            {showEmployeeFilter ? (
              <SearchBox key={searchResetCount} value={params.search} onChange={(value) => setFilter('search', value)} placeholder="Search name or ID" label="Search employees" />
            ) : null}
            <Button variant="ghost" aria-expanded={showMore} onClick={() => setShowMore(!showMore)}>
              <SlidersHorizontalIcon aria-hidden="true" />
              {showMore ? 'Fewer filters' : 'More filters'}
            </Button>
            {/* Requests with at least one day between From and To. */}
            {showMore ? (
              <>
                <DateFilter id="leave-from" label="From" value={params.from} onChange={(value) => setFilter('from', value)} />
                <DateFilter id="leave-to" label="To" value={params.to} onChange={(value) => setFilter('to', value)} />
              </>
            ) : null}
            {showEmployeeFilter ? (
              <FilterSelect
                id="leave-employee"
                label="Employee"
                value={params.employeeId}
                onChange={(value) => setFilter('employeeId', value)}
                options={employeeOptions}
                className="col-span-2"
              />
            ) : null}
            {showDepartmentFilter && showMore ? (
              <FilterSelect
                id="leave-department"
                label="Department"
                value={params.departmentId}
                onChange={(value) => setFilter('departmentId', value)}
                options={departmentOptions}
              />
            ) : null}
            {canListLeaveTypes && showMore ? (
              <FilterSelect
                id="leave-type"
                label="Leave type"
                value={params.leaveType}
                onChange={(value) => setFilter('leaveType', value)}
                options={leaveTypeOptions}
                // Phones: next to Department, or a whole row when Department is hidden.
                className={showDepartmentFilter ? undefined : 'col-span-2'}
              />
            ) : null}
            <FilterSelect
              id="leave-sort"
              label="Sort order"
              value={params.sort}
              onChange={(value) => setFilter('sort', value)}
              options={[
                { value: '-createdAt', label: 'Newest submitted' },
                { value: 'createdAt', label: 'Oldest submitted' },
                { value: 'startDate', label: 'Start date (soonest)' },
                { value: '-startDate', label: 'Start date (latest)' },
              ]}
              className="col-span-2 sm:ml-auto"
            />
            {/* Leave Requests Report: the same filters as the list (the backend keeps Employees to their own
                requests, and a Department Head to their own and their team's). */}
            <ExportButtons path="/leaves/export" params={{ ...params, ...peopleFilters }} fileName="leave-requests-report" disabled={rangeInvalid || waitsForOwnId} />
          </ListToolbar>

          {rangeInvalid ? <EmptyState filtered title="Check the dates" text="The From date must be on or before the To date." /> : null}
          {waitsForOwnId && !own.known ? <LoadingRows /> : null}
          {waitsForOwnId && own.known ? <EmptyState title="No employee record" text="Your account has no employee record, so it has no leave." /> : null}
          {!rangeInvalid && leaves.isLoading ? <LoadingRows /> : null}
          {!rangeInvalid && leaves.isError ? <ErrorState error={leaves.error} onRetry={leaves.refetch} /> : null}
          {!rangeInvalid && leaves.data && leaves.data.items.length === 0 ? (
            <EmptyState
              filtered={filtered}
              title={emptyTitle}
              text={emptyText}
              action={
                !filtered && canRequest && !team ? (
                  <Button size="sm" onClick={() => setRequestOpen(true)}>
                    Request leave
                  </Button>
                ) : null
              }
            />
          ) : null}
          {!rangeInvalid && leaves.data && leaves.data.items.length > 0 ? (
            <div aria-busy={leaves.isFetching}>
              {isMyLeave ? (
                <div className={leaves.isFetching ? 'opacity-60' : undefined}>
                  <MyLeaveList leaves={leaves.data.items} onOpen={setSelectedId} />
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Employee</TableHead>
                      {/* Type is hidden below 1024px (shown under the name). */}
                      <TableHead className="hidden lg:table-cell">Type</TableHead>
                      <TableHead>Period</TableHead>
                      {/* Below 1024px Days, Status and Submitted show under Period. */}
                      <TableHead className="hidden lg:table-cell">Days</TableHead>
                      <TableHead className="hidden lg:table-cell">Status</TableHead>
                      <TableHead className="hidden lg:table-cell">Submitted</TableHead>
                      <TableHead>
                        <span className="sr-only">Details</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className={leaves.isFetching ? 'opacity-60' : undefined}>
                    {leaves.data.items.map((leave) => (
                      <LeaveRow
                        key={leave.id}
                        leave={leave}
                        canReview={canReviewRow(leave)}
                        isOwn={team && Boolean(leave.employee) && leave.employee.id === ownEmployeeId}
                        onOpen={() => setSelectedId(leave.id)}
                      />
                    ))}
                  </TableBody>
                </Table>
              )}
              <Pagination meta={leaves.data.meta} onPageChange={(page) => setFilter('page', page)} isFetching={leaves.isFetching} />
            </div>
          ) : null}
        </Card>
      ) : null}

      {/* The report of everyone's balances: HR / Super Admin only. */}
      {organisation && view === 'history' ? (
        <div className="mt-6">
          <AllBalancesExport />
        </div>
      ) : null}

      <LeaveDetailsDialog
        leave={selected}
        canReview={seesOthers && canApprove && !selectedIsOwn}
        canCancel={can('leave:request') && selectedIsOwn}
        onOpenChange={(open) => !open && setSelectedId(null)}
      />
      <LeaveRequestDialog open={requestOpen} onOpenChange={setRequestOpen} />
    </>
  )
}
