import { ChevronRightIcon, PlusIcon } from 'lucide-react'
import { useState } from 'react'
import { ExportButtons } from '@/components/ExportButtons'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/ListToolbar'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { LeaveStatusBadge } from '@/components/StatusBadges'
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
import { LeaveBalanceTable } from './LeaveBalanceTable'
import { LeaveDetailsDialog } from './LeaveDetailsDialog'
import { LeaveRequestDialog } from './LeaveRequestDialog'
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

// The Organisation / Mine tabs for HR and Super Admin.
const VIEW_TABS = [
  { value: 'organisation', label: 'Organisation' },
  { value: 'mine', label: 'Mine' },
]

// One row of the leave table. Clicking the row or its button opens the details.
//   showEmployee  show the Employee column (organisation view)
//   canReview     the user may approve / reject, so pending requests say "Review"
//   onOpen        opens the details dialog for this request
function LeaveRow({ leave, showEmployee, canReview, onOpen }) {
  let buttonText = 'View'
  if (canReview && leave.status === 'pending') {
    buttonText = 'Review'
  }

  return (
    <TableRow className="cursor-pointer" onClick={onOpen}>
      {showEmployee ? (
        <TableCell>
          <span className="font-medium">{fullName(leave.employee)}</span>
          <span className="block text-xs text-muted-foreground">#{leave.employee ? leave.employee.employeeCode : ''}</span>
          {/* Phones and tablets: the leave type goes here, to save a column. */}
          <span className="block text-xs text-muted-foreground lg:hidden">{leave.leaveTypeName}</span>
        </TableCell>
      ) : null}
      <TableCell className={showEmployee ? 'hidden lg:table-cell' : undefined}>{leave.leaveTypeName}</TableCell>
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

export default function LeavePage() {
  const { can, scope } = useSession()
  const own = useOwnEmployee()
  const { params, setParam, clear, searchParams, setSearchParams } = useListParams(DEFAULTS)
  const [selectedId, setSelectedId] = useState(null)
  // Used as the search box key: "Clear filters" adds 1, which gives a fresh, empty box.
  const [searchResetCount, setSearchResetCount] = useState(0)
  // HR / Super Admin with their own employee record can switch between
  // "organisation" (everyone's requests) and "mine" (only their own requests).
  // This only changes what the list shows; reviewing works exactly as before.
  const [view, setView] = useState('organisation')

  const organisation = scope === 'all'
  const canRequest = can('leave:request') && Boolean(own.employee)
  const requestOpen = canRequest && searchParams.get('new') === '1'
  const ownEmployeeId = own.employee ? own.employee.id : null

  // Search, Employee and Department are only for HR / Super Admin on the Organisation tab.
  const showEmployeeFilter = organisation && view === 'organisation'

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
    departmentIdFilter = params.departmentId
  }
  // The filters sent to the list and to the export.
  const peopleFilters = { employeeId: employeeIdFilter, search: searchFilter, departmentId: departmentIdFilter }

  // Sending from > to would be refused by the backend; show it here instead.
  const rangeInvalid = Boolean(params.from && params.to && params.from > params.to)
  const leaves = useListLeavesQuery({ ...params, limit: 15, ...peopleFilters }, { skip: rangeInvalid })

  // Choices for the Employee filter: "All employees", then every employee (up to 100).
  const employees = useListEmployeesQuery({ limit: 100, sort: 'employeeCode' }, { skip: !organisation })
  const employeeOptions = [{ value: '', label: 'All employees' }]
  if (employees.data) {
    for (const employee of employees.data.items) {
      employeeOptions.push({ value: employee.id, label: '#' + employee.employeeCode + ' ' + fullName(employee) })
    }
  }

  // Choices for the Department filter: "All departments", then every department.
  const canViewDepartments = can('departments:view')
  const showDepartmentFilter = showEmployeeFilter && canViewDepartments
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

  function clearFilters() {
    clear(['status', 'search', 'from', 'to', 'employeeId', 'departmentId', 'leaveType'])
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
  } else if (canRequest) {
    emptyText = 'Requests you submit will appear here.'
  }

  // "My leave balance" is shown to employees (the table itself shows a short note
  // when no employee record is linked). On the organisation view of HR and
  // Super Admin it is shown only when their account has its own employee record.
  let showOwnBalance = true
  if (organisation && !ownEmployeeId) {
    showOwnBalance = false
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
        title={organisation ? 'Leave Requests' : 'My Leave'}
        description={organisation ? 'Review and track leave requests across the organisation.' : 'Request leave and follow your requests.'}
        actions={
          canRequest ? (
            <Button onClick={() => setRequestOpen(true)}>
              <PlusIcon aria-hidden="true" />
              Request leave
            </Button>
          ) : null
        }
      />
      {/* Employees (My Leave): own balance first, then the requests. */}
      {showOwnBalance && !organisation ? (
        <div className="mb-6">
          <LeaveBalanceTable showExport />
        </div>
      ) : null}
      {/* Organisation / Mine (only for HR and Super Admin who have their own employee record). */}
      {organisation && ownEmployeeId ? (
        <SegmentedTabs label="Leave view" options={VIEW_TABS} value={view} onChange={setView} className="mb-4" />
      ) : null}
      <Card>
        <ListToolbar onClear={clearFilters} showClear={filtered}>
          <SegmentedTabs label="Filter by status" size="sm" className="col-span-2" options={STATUS_TABS} value={params.status} onChange={(value) => setParam('status', value)} />
          {showEmployeeFilter ? (
            <SearchBox key={searchResetCount} value={params.search} onChange={(value) => setParam('search', value)} placeholder="Search name or ID" label="Search employees" />
          ) : null}
          {/* Requests with at least one day between From and To. */}
          <DateFilter id="leave-from" label="From" value={params.from} onChange={(value) => setParam('from', value)} />
          <DateFilter id="leave-to" label="To" value={params.to} onChange={(value) => setParam('to', value)} />
          {showEmployeeFilter ? (
            <FilterSelect
              id="leave-employee"
              label="Employee"
              value={params.employeeId}
              onChange={(value) => setParam('employeeId', value)}
              options={employeeOptions}
              className="col-span-2"
            />
          ) : null}
          {showDepartmentFilter ? (
            <FilterSelect
              id="leave-department"
              label="Department"
              value={params.departmentId}
              onChange={(value) => setParam('departmentId', value)}
              options={departmentOptions}
            />
          ) : null}
          {canListLeaveTypes ? (
            <FilterSelect
              id="leave-type"
              label="Leave type"
              value={params.leaveType}
              onChange={(value) => setParam('leaveType', value)}
              options={leaveTypeOptions}
              // Phones: next to Department, or a whole row when Department is hidden.
              className={showDepartmentFilter ? undefined : 'col-span-2'}
            />
          ) : null}
          <FilterSelect
            id="leave-sort"
            label="Sort order"
            value={params.sort}
            onChange={(value) => setParam('sort', value)}
            options={[
              { value: '-createdAt', label: 'Newest submitted' },
              { value: 'createdAt', label: 'Oldest submitted' },
              { value: 'startDate', label: 'Start date (soonest)' },
              { value: '-startDate', label: 'Start date (latest)' },
            ]}
            className="col-span-2 sm:ml-auto"
          />
          {/* Leave Requests Report: the same filters as the list (the backend keeps Employees to their own requests). */}
          <ExportButtons path="/leaves/export" params={{ ...params, ...peopleFilters }} fileName="leave-requests-report" disabled={rangeInvalid} />
        </ListToolbar>

        {rangeInvalid ? <EmptyState filtered title="Check the dates" text="The From date must be on or before the To date." /> : null}
        {!rangeInvalid && leaves.isLoading ? <LoadingRows /> : null}
        {!rangeInvalid && leaves.isError ? <ErrorState error={leaves.error} onRetry={leaves.refetch} /> : null}
        {!rangeInvalid && leaves.data && leaves.data.items.length === 0 ? (
          <EmptyState
            filtered={filtered}
            title={emptyTitle}
            text={emptyText}
            action={
              !filtered && canRequest ? (
                <Button size="sm" onClick={() => setRequestOpen(true)}>
                  Request leave
                </Button>
              ) : null
            }
          />
        ) : null}
        {!rangeInvalid && leaves.data && leaves.data.items.length > 0 ? (
          <div aria-busy={leaves.isFetching}>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  {organisation ? <TableHead>Employee</TableHead> : null}
                  {/* With the Employee column, Type is hidden below 1024px (shown under the name). */}
                  <TableHead className={organisation ? 'hidden lg:table-cell' : undefined}>Type</TableHead>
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
                    showEmployee={organisation}
                    canReview={organisation && can('leave:approve')}
                    onOpen={() => setSelectedId(leave.id)}
                  />
                ))}
              </TableBody>
            </Table>
            <Pagination meta={leaves.data.meta} onPageChange={(page) => setParam('page', page)} isFetching={leaves.isFetching} />
          </div>
        ) : null}
      </Card>

      {/* HR and Super Admin: the requests come first, then own balance and the report. */}
      {showOwnBalance && organisation ? (
        <div className="mt-6">
          <LeaveBalanceTable showExport />
        </div>
      ) : null}
      {organisation && view === 'organisation' ? (
        <div className="mt-6">
          <AllBalancesExport />
        </div>
      ) : null}

      <LeaveDetailsDialog
        leave={selected}
        canReview={organisation && can('leave:approve') && !selectedIsOwn}
        canCancel={can('leave:request') && selectedIsOwn}
        onOpenChange={(open) => !open && setSelectedId(null)}
      />
      <LeaveRequestDialog open={requestOpen} onOpenChange={setRequestOpen} />
    </>
  )
}
