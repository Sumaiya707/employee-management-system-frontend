import { ChevronRightIcon, PlusIcon } from 'lucide-react'
import { useState } from 'react'
import { ExportButtons } from '@/components/ExportButtons'
import { FilterSelect, ListToolbar } from '@/components/ListToolbar'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { LeaveStatusBadge } from '@/components/StatusBadges'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { NativeSelect } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useSession } from '@/features/auth/useSession'
import { useOwnEmployee } from '@/features/profile/useOwnEmployee'
import { useListParams } from '@/hooks/useListParams'
import { LEAVE_STATUS_LABELS, formatDate, fullName } from '@/lib/format'
import { cn } from '@/lib/utils'
import { LeaveBalanceTable } from './LeaveBalanceTable'
import { LeaveDetailsDialog } from './LeaveDetailsDialog'
import { LeaveRequestDialog } from './LeaveRequestDialog'
import { useListLeavesQuery } from './leaveApi'

const DEFAULTS = { status: '', sort: '-createdAt' }

// The status tabs above the table. The value '' means "all statuses".
const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'pending', label: LEAVE_STATUS_LABELS.pending },
  { value: 'approved', label: LEAVE_STATUS_LABELS.approved },
  { value: 'rejected', label: LEAVE_STATUS_LABELS.rejected },
  { value: 'cancelled', label: LEAVE_STATUS_LABELS.cancelled },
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
        </TableCell>
      ) : null}
      <TableCell>{leave.leaveTypeName}</TableCell>
      <TableCell>
        {formatDate(leave.startDate)}
        {leave.endDate !== leave.startDate ? ' – ' + formatDate(leave.endDate) : ''}
      </TableCell>
      <TableCell className="tabular-nums">{leave.days}</TableCell>
      <TableCell>
        <LeaveStatusBadge status={leave.status} />
      </TableCell>
      <TableCell className="text-muted-foreground">{formatDate(leave.createdAt)}</TableCell>
      <TableCell className="text-right">
        <Button
          variant="ghost"
          size="sm"
          onClick={(event) => {
            // Stop the click from also reaching the row (it would open the dialog twice).
            event.stopPropagation()
            onOpen()
          }}
          aria-label={'Open ' + leave.leaveTypeName + ' from ' + formatDate(leave.startDate)}
        >
          {buttonText}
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
    <Card className="mb-6">
      <CardHeader>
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
  const { params, setParam, searchParams, setSearchParams } = useListParams(DEFAULTS)
  const [selectedId, setSelectedId] = useState(null)
  // HR / Super Admin with their own employee record can switch between
  // "organisation" (everyone's requests) and "mine" (only their own requests).
  // This only changes what the list shows; reviewing works exactly as before.
  const [view, setView] = useState('organisation')

  const organisation = scope === 'all'
  const canRequest = can('leave:request') && Boolean(own.employee)
  const requestOpen = canRequest && searchParams.get('new') === '1'
  const ownEmployeeId = own.employee ? own.employee.id : null

  // "Mine" filters the list by the own employee id.
  let employeeIdFilter = undefined
  if (view === 'mine' && ownEmployeeId) {
    employeeIdFilter = ownEmployeeId
  }
  const leaves = useListLeavesQuery({ ...params, limit: 15, employeeId: employeeIdFilter })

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
      {showOwnBalance ? (
        <div className="mb-6">
          <LeaveBalanceTable showExport />
        </div>
      ) : null}
      {organisation && view === 'organisation' ? <AllBalancesExport /> : null}
      {/* Organisation / Mine (only for HR and Super Admin who have their own employee record). */}
      {organisation && ownEmployeeId ? (
        <div className="mb-4 flex gap-2">
          <Button variant={view === 'organisation' ? 'default' : 'outline'} aria-pressed={view === 'organisation'} onClick={() => setView('organisation')}>
            Organisation
          </Button>
          <Button variant={view === 'mine' ? 'default' : 'outline'} aria-pressed={view === 'mine'} onClick={() => setView('mine')}>
            Mine
          </Button>
        </div>
      ) : null}
      <Card>
        <ListToolbar>
          <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-1 rounded-md bg-muted p-1">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.value || 'all'}
                type="button"
                onClick={() => setParam('status', tab.value)}
                aria-pressed={params.status === tab.value}
                className={cn(
                  'h-7 rounded-sm px-3 text-[13px] transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  params.status === tab.value ? 'bg-card font-medium text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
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
            className="sm:ml-auto"
          />
          {/* Leave Requests Report: the same filters as the list (the backend keeps Employees to their own requests). */}
          <ExportButtons path="/leaves/export" params={{ ...params, employeeId: employeeIdFilter }} fileName="leave-requests-report" />
        </ListToolbar>

        {leaves.isLoading ? <LoadingRows /> : null}
        {leaves.isError ? <ErrorState error={leaves.error} onRetry={leaves.refetch} /> : null}
        {leaves.data && leaves.data.items.length === 0 ? (
          <EmptyState
            filtered={Boolean(params.status)}
            title={params.status ? 'No ' + LEAVE_STATUS_LABELS[params.status].toLowerCase() + ' requests' : 'No leave requests yet'}
            text={!params.status && canRequest ? 'Requests you submit will appear here.' : undefined}
            action={
              !params.status && canRequest ? (
                <Button size="sm" onClick={() => setRequestOpen(true)}>
                  Request leave
                </Button>
              ) : null
            }
          />
        ) : null}
        {leaves.data && leaves.data.items.length > 0 ? (
          <div aria-busy={leaves.isFetching}>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  {organisation ? <TableHead>Employee</TableHead> : null}
                  <TableHead>Type</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Days</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Submitted</TableHead>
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
