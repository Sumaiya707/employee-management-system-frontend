// "Daily status" on the Attendance page (HR / Super Admin) and Team Attendance
// (Department Heads): where everyone is on one day (GET /api/attendance/daily).
// A Department Head gets only their current team from the backend (not themselves),
// so for them there is no Department filter.
// The backend works the statuses out when asked (nothing is stored); the rules are
// explained in DAY_STATUS_LABELS (lib/format.js). Here they are put in four groups.
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from 'lucide-react'
import { useState } from 'react'
import { FilterSelect, SearchBox } from '@/components/ListToolbar'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { DayStatusBadge } from '@/components/StatusBadges'
import { UserAvatar } from '@/components/UserAvatar'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useSession } from '@/features/auth/useSession'
import { useListDepartmentsQuery } from '@/features/departments/departmentsApi'
import { addDays, getToday, longDateText } from '@/lib/calendarDates'
import { formatTime, fullName, shiftTimeText } from '@/lib/format'
import { cn } from '@/lib/utils'
import { AddAttendanceDialog } from './AddAttendanceDialog'
import { useGetDailyStatusQuery } from './attendanceApi'

// The groups, in the order they are shown. Every status is in exactly one group.
const GROUPS = [
  { key: 'missing', title: 'Not clocked in', hint: 'Expected to work', color: 'bg-chart-4', statuses: ['not_clocked_in', 'absent'] },
  { key: 'incomplete', title: 'Missing clock-out', hint: 'HR corrects these', color: 'bg-danger', statuses: ['incomplete'] },
  { key: 'in', title: 'Clocked in', hint: 'Working or finished', color: 'bg-chart-1', statuses: ['clocked_in', 'late', 'present'] },
  { key: 'away', title: 'Away', hint: 'Leave, holiday or no shift', color: 'bg-chart-3', statuses: ['on_leave', 'holiday', 'not_scheduled'] },
]

// One number at the top; pressing it shows only that group.
function GroupButton({ group, count, isChosen, onClick }) {
  return (
    <button
      type="button"
      aria-pressed={isChosen}
      onClick={onClick}
      className={cn(
        'min-w-0 border-b-2 px-4 py-3 text-left transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset sm:px-5',
        isChosen ? 'border-b-accent bg-muted/50' : 'border-b-transparent',
      )}
    >
      <span className="flex items-center gap-2 text-[13px]">
        <span className={cn('size-2.5 shrink-0 rounded-sm', group.color)} aria-hidden="true" />
        {group.title}
      </span>
      <span className="mt-0.5 block text-2xl font-semibold tabular-nums">{count}</span>
      <span className="block text-xs text-muted-foreground">{group.hint}</span>
    </button>
  )
}

// One person. onAdd: HR adds a missing record (undefined = not allowed).
function PersonRow({ row, onAdd }) {
  let shiftText = 'No shift'
  if (row.shift) {
    shiftText = row.shift.name + ' · ' + shiftTimeText(row.shift)
  }
  let timesText = ''
  if (row.clockIn) {
    timesText = formatTime(row.clockIn) + ' – ' + (row.clockOut ? formatTime(row.clockOut) : 'no clock-out yet')
  }
  // Still working, but clocked in after the grace period.
  const cameLate = row.arrivalStatus === 'late' && row.status !== 'late'

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:px-5">
      <UserAvatar person={row.employee} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {fullName(row.employee)}
          <span className="ml-1.5 font-normal text-muted-foreground">#{row.employee.employeeCode}</span>
        </p>
        <p className="text-[13px] text-muted-foreground">
          {shiftText}
          {timesText ? <span className="lg:hidden">{' · ' + timesText}</span> : null}
        </p>
      </div>
      <span className="hidden w-48 text-sm text-muted-foreground tabular-nums lg:block">{timesText}</span>
      <div className="flex flex-wrap items-center justify-end gap-1.5 sm:min-w-44">
        {cameLate ? <Badge variant="warning">Late</Badge> : null}
        <DayStatusBadge status={row.status} />
        {onAdd ? (
          <Button variant="row" size="icon-sm" className="px-0" onClick={onAdd} aria-label={'Add attendance of ' + fullName(row.employee)} title="Add attendance">
            <PlusIcon aria-hidden="true" />
          </Button>
        ) : null}
      </div>
    </li>
  )
}

export function DailyStatusBoard() {
  const { can, scope } = useSession()
  // '' = today (the backend uses its own "today" in the company time zone).
  const [date, setDate] = useState('')
  // '' = all departments.
  const [departmentId, setDepartmentId] = useState('')
  // '' = all groups.
  const [chosenGroup, setChosenGroup] = useState('')
  // Search by employee name or employee ID.
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  // The employee who gets a missing attendance record ({ id, name }), or null.
  const [adding, setAdding] = useState(null)
  const daily = useGetDailyStatusQuery({ date: date, departmentId: departmentId, search: search, page: page, limit: 100 })

  // The Department filter is shown only to HR / Super Admin (scope "all") who may
  // see departments. A Department Head's team is always one department.
  const canViewDepartments = can('departments:view') && scope === 'all'
  const departments = useListDepartmentsQuery({ limit: 100, sort: 'name' }, { skip: !canViewDepartments })
  const departmentOptions = [{ value: '', label: 'All departments' }]
  if (departments.data) {
    for (const department of departments.data.items) {
      departmentOptions.push({ value: department.id, label: department.name })
    }
  }

  // "2026-12-31", like the dates of the backend.
  const today = getToday().text
  let shownDate = today
  if (date) {
    shownDate = date
  } else if (daily.data) {
    shownDate = daily.data.date
  }
  // HR / Super Admin may add a missing record of a PAST day (the backend checks it too).
  const canAdd = can('attendance:manage') && scope === 'all' && shownDate < today

  function chooseDate(newDate) {
    setDate(newDate)
    setPage(1)
  }

  function rowsOf(group) {
    return daily.data.items.filter((row) => group.statuses.includes(row.status))
  }

  let emptyText = 'Employees who had joined by this day appear here.'
  if (scope === 'department') {
    emptyText = 'Your team members who had joined by this day appear here.'
  }
  if (search) {
    emptyText = 'No employees match this search. Try another name or employee ID.'
  }

  let content
  if (daily.isLoading) {
    content = <LoadingRows />
  } else if (daily.isError) {
    content = <ErrorState error={daily.error} onRetry={daily.refetch} />
  } else if (daily.data.items.length === 0) {
    content = <EmptyState filtered={Boolean(departmentId || search)} title="No employees" text={emptyText} />
  } else {
    const shownGroups = GROUPS.filter((group) => (chosenGroup === '' || group.key === chosenGroup) && rowsOf(group).length > 0)
    content = (
      <div aria-busy={daily.isFetching} className={daily.isFetching ? 'opacity-60' : undefined}>
        {/* isHoliday = a holiday for EVERYONE. A religion's holiday is shown only in
            the rows of that religion's employees (status "Holiday"). */}
        {daily.data.isHoliday ? (
          <div className="p-4 pb-0">
            <Alert>This day is a holiday for everyone: nobody is Late or Absent.</Alert>
          </div>
        ) : null}
        <div className="grid grid-cols-2 border-b xl:grid-cols-4">
          {GROUPS.map((group) => (
            <GroupButton
              key={group.key}
              group={group}
              count={rowsOf(group).length}
              isChosen={chosenGroup === group.key}
              onClick={() => setChosenGroup(chosenGroup === group.key ? '' : group.key)}
            />
          ))}
        </div>
        {shownGroups.length === 0 ? <EmptyState title="Nobody here" text="Choose another group, or press the same one again to see everyone." /> : null}
        {shownGroups.map((group) => {
          const rows = rowsOf(group)
          const hasAdd = canAdd && rows.some((row) => row.attendanceId === null)
          return (
            <section key={group.key}>
              <h2 className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-b bg-muted/40 px-4 py-2 text-[13px] font-medium sm:px-5">
                <span>
                  {group.title} <span className="font-normal text-muted-foreground">({rows.length})</span>
                </span>
              </h2>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border bg-muted/60 px-4 py-2 text-xs font-bold tracking-[0.06em] text-foreground uppercase sm:px-5">
                <span className="size-8 shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1">Employee</span>
                <span className="hidden w-48 lg:block">Time</span>
                <div className="flex items-center justify-end gap-1.5 sm:min-w-44">
                  <span>Status</span>
                  {hasAdd ? <span>Action</span> : null}
                </div>
              </div>
              <ul className="divide-y border-b">
                {rows.map((row) => {
                  let onAdd
                  if (canAdd && row.attendanceId === null) {
                    onAdd = () => setAdding({ id: row.employee.id, name: fullName(row.employee) })
                  }
                  return <PersonRow key={row.employee.id} row={row} onAdd={onAdd} />
                })}
              </ul>
            </section>
          )
        })}
        {/* More than 100 people: the numbers above are for this page of people. */}
        {daily.data.meta.totalPages > 1 ? <Pagination meta={daily.data.meta} onPageChange={setPage} isFetching={daily.isFetching} /> : null}
      </div>
    )
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2 border-b p-4">
        <Button variant="outline" size="icon" aria-label="Previous day" onClick={() => chooseDate(addDays(shownDate, -1))}>
          <ChevronLeftIcon aria-hidden="true" />
        </Button>
        <Button variant="outline" size="icon" aria-label="Next day" disabled={shownDate >= today} onClick={() => chooseDate(addDays(shownDate, 1))}>
          <ChevronRightIcon aria-hidden="true" />
        </Button>
        <Button variant="outline" disabled={shownDate === today} onClick={() => chooseDate('')}>
          Today
        </Button>
        <p className="mr-auto px-1 text-sm font-medium">{longDateText(shownDate)}</p>
        <Input type="date" aria-label="Choose a day" value={shownDate} max={today} onChange={(event) => chooseDate(event.target.value)} className="w-auto" />
        <SearchBox
          value={search}
          onChange={(value) => {
            setSearch(value)
            setPage(1)
          }}
          placeholder="Search name or ID"
          label="Search employees"
        />
        {canViewDepartments ? (
          <FilterSelect
            id="daily-department"
            label="Department"
            value={departmentId}
            onChange={(value) => {
              setDepartmentId(value)
              setPage(1)
            }}
            options={departmentOptions}
          />
        ) : null}
      </div>
      {content}
      <AddAttendanceDialog employee={adding} date={shownDate} onClose={() => setAdding(null)} />
    </Card>
  )
}
