// Main purpose: Shows attendance history, today's summary and clock controls.
import { PencilIcon, SlidersHorizontalIcon } from 'lucide-react'
import { useState } from 'react'
import { ExportButtons } from '@/components/ExportButtons'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/ListToolbar'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { AttendanceStatusBadge, DayStatusBadge } from '@/components/StatusBadges'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableCellNote, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useSession } from '@/features/auth/useSession'
import { useListDepartmentsQuery } from '@/features/departments/departmentsApi'
import { useListDesignationsQuery } from '@/features/designations/designationsApi'
import { useListEmployeesQuery } from '@/features/employees/employeesApi'
import { useOwnEmployee } from '@/features/profile/useOwnEmployee'
import { useListParams } from '@/hooks/useListParams'
import { designationLabel, formatDate, formatMinutes, formatTime, fullName } from '@/lib/format'
import { useGetDailyStatusQuery, useListAttendanceQuery } from './attendanceApi'
import { CorrectAttendanceDialog } from './CorrectAttendanceDialog'
import { TodayAttendanceCard } from './TodayAttendanceCard'

// Default list filters stored in the address bar.
const DEFAULTS = { search: '', from: '', to: '', status: '', employeeId: '', departmentId: '', designationId: '' }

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

// Phones and tablets: the hidden columns of one record as a short grey line,
// e.g. "Dec 3, 2026 · In 09:02 AM · Out 05:10 PM · Worked 8 h 8 min · Morning Shift".
//   showDate  also show the date (the organisation list hides the Date column)
function AttendanceNote({ record, showDate = false }) {
  let text = 'In ' + formatTime(record.clockIn)
  text = text + ' · Out ' + (record.clockOut ? formatTime(record.clockOut) : '—')
  text = text + ' · Worked ' + formatMinutes(record.workedMinutes)
  text = text + ' · ' + (record.shift ? record.shift.name : 'No shift')
  if (showDate) {
    text = formatDate(record.workDate) + ' · ' + text
  }
  if (record.correctedBy) {
    text = text + ' · Corrected by ' + fullName(record.correctedBy)
    if (record.correctionNote) {
      text = text + ': ' + record.correctionNote
    }
  }
  return <TableCellNote className="font-normal">{text}</TableCellNote>
}

// personal = true: the page shows only the logged-in person's own attendance
// (/my-attendance, used by Department Heads).
// Main attendance page for personal and organisation views.
export default function AttendancePage({ personal = false }) {
  const { can, scope, isSuperAdmin } = useSession()
  const own = useOwnEmployee()
  const { params, searchParams, setSearchParams } = useListParams(DEFAULTS)
  const [correcting, setCorrecting] = useState(null)
  // Used as the search box key: "Clear filters" adds 1, which gives a fresh, empty box.
  const [searchResetCount, setSearchResetCount] = useState(0)

  // Who sees more than their own records?
  //   organisation - HR / Super Admin (scope "all"): everyone's records
  // Employees and Department Heads always see only their own records.
  const organisation = scope === 'all' && !personal
  const seesOthers = organisation

  // The own employee record's id (HR staff can have one too), or null.
  let ownEmployeeId = null
  if (own.employee) {
    ownEmployeeId = own.employee.id
  }

  // HR switches between these views. The choice is in the address bar
  // (?view=mine), so links can open a view and reloading keeps it.
  //   "records" - Attendance History (HR / Super Admin: everyone's records,
  //               with four compact today summary metrics at the top)
  //   "mine"    - only the own records (HR, with an employee record, and the
  //               personal page used by Department Heads)
  // The Super Admin only has Attendance History: My Attendance is not exposed.
  const viewInAddress = searchParams.get('view')
  let tab = 'records'
  if (personal) {
    tab = 'mine'
  } else if (organisation && !isSuperAdmin && viewInAddress === 'mine' && !(own.known && ownEmployeeId === null)) {
    tab = 'mine'
  }
  // The people filters chosen on the Records view: search, employee, department
  // and designation. "Mine" always shows only the own records, so it uses the
  // own employee id and none of the other people filters.
  let employeeIdFilter = params.employeeId
  let departmentIdFilter = params.departmentId
  let designationIdFilter = params.designationId
  let searchFilter = params.search
  if (tab === 'mine' && ownEmployeeId) {
    employeeIdFilter = ownEmployeeId
    departmentIdFilter = ''
    designationIdFilter = ''
    searchFilter = ''
  }
  // The filters sent to the list and to the export.
  const peopleFilters = { employeeId: employeeIdFilter, departmentId: departmentIdFilter, designationId: designationIdFilter, search: searchFilter }

  // Sending from > to would be refused by the backend; show it here instead.
  // "Mine" must never show other people's records, so it waits for the own id.
  const waitsForOwnId = tab === 'mine' && ownEmployeeId === null
  const rangeInvalid = Boolean(params.from && params.to && params.from > params.to)
  const attendance = useListAttendanceQuery({ ...params, limit: 15, ...peopleFilters }, { skip: rangeInvalid || waitsForOwnId })

  // Search and Employee: HR / Super Admin only (Records view).
  // Department and Designation: also only HR / Super Admin.
  const showPeopleFilters = organisation && tab === 'records'
  // The Employee filter choices are everyone (HR / Super Admin).
  const employees = useListEmployeesQuery({ limit: 100, sort: 'employeeCode' }, { skip: !organisation })
  const departments = useListDepartmentsQuery({ limit: 100, sort: 'name' }, { skip: !organisation || !can('departments:view') })
  const designations = useListDesignationsQuery({ limit: 100, sort: 'name' }, { skip: !organisation || !can('designations:view') })

  // The four compact summary metrics show today's status for everyone. The
  // existing daily status endpoint computes the statuses (the same rules as the
  // attendance records); Away is approved leave only.
  const dailySummary = useGetDailyStatusQuery({ limit: 100 }, { skip: !showPeopleFilters })
  const summaryCounts = { notClockedIn: 0, missingClockOut: 0, clockedIn: 0, away: 0 }
  if (dailySummary.data) {
    for (const row of dailySummary.data.items) {
      if (row.status === 'not_clocked_in' || row.status === 'absent') {
        summaryCounts.notClockedIn += 1
      } else if (row.status === 'incomplete') {
        summaryCounts.missingClockOut += 1
      } else if (row.status === 'clocked_in' || row.status === 'late' || row.status === 'present') {
        summaryCounts.clockedIn += 1
      } else if (row.status === 'on_leave') {
        summaryCounts.away += 1
      }
    }
  }
  const summaryMetrics = [
    { label: 'Not clocked in', count: dailySummary.data ? summaryCounts.notClockedIn : '—' },
    { label: 'Missing clock-out', count: dailySummary.data ? summaryCounts.missingClockOut : '—' },
    { label: 'Clocked in', count: dailySummary.data ? summaryCounts.clockedIn : '—' },
    { label: 'Away', count: dailySummary.data ? summaryCounts.away : '—' },
  ]

  // Choices for the Employee filter: "All employees", then every employee (up to 100).
  const employeeOptions = [{ value: '', label: 'All employees' }]
  if (employees.data) {
    for (const employee of employees.data.items) {
      employeeOptions.push({ value: employee.id, label: '#' + employee.employeeCode + ' ' + fullName(employee) })
    }
  }
  // Choices for the Department filter: "All departments", then every department.
  const departmentOptions = [{ value: '', label: 'All departments' }]
  if (departments.data) {
    for (const department of departments.data.items) {
      departmentOptions.push({ value: department.id, label: department.name })
    }
  }
  // Choices for the Designation filter: "All designations", then every designation
  // as "Department — Designation" (the same name can exist in several departments).
  const designationOptions = [{ value: '', label: 'All designations' }]
  if (designations.data) {
    for (const designation of designations.data.items) {
      designationOptions.push({ value: designation.id, label: designationLabel(designation.department, designation) })
    }
  }
  // Nobody corrects their own attendance, so "Mine" has no Correct buttons.
  // Corrections are for HR / Super Admin only (never a Department Head).
  const canCorrect = organisation && can('attendance:manage') && tab !== 'mine'
  // Clocking in is personal: never on the organisation's views.
  const canClock = can('attendance:clock') && Boolean(own.employee) && (!seesOthers || tab === 'mine')
  const filtered = Boolean(params.search || params.from || params.to || params.status || params.employeeId || params.departmentId || params.designationId)

  // Sets one filter and stays on this view (without "view" in the address, removing
  // the last filter would open the first view again).
  function setFilter(key, value) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.set('view', tab)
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
    setSearchParams({ view: tab }, { replace: true })
    setSearchResetCount((count) => count + 1)
  }

  // "More filters" starts open when one of them is in use.
  const [showMore, setShowMore] = useState(Boolean(params.status || params.employeeId || params.departmentId || params.designationId))

  // The list (loading, error, empty or table) is only shown for a valid date range.
  const isRangeValid = !rangeInvalid

  // Title and text shown when the list is empty.
  let emptyTitle = 'No attendance records yet'
  let emptyText = 'Records appear when employees clock in.'
  if (filtered) {
    emptyTitle = 'No matching records'
    emptyText = 'Try other dates or clear the filters.'
  } else if (canClock) {
    emptyText = 'Records appear after you clock in.'
  }

  // The text under the page title.
  let pageDescription = 'Your clock-in and clock-out history.'
  if (organisation && tab !== 'mine') {
    pageDescription = 'Where everyone is today, and all earlier records.'
  }

  let pageHeading = 'My Attendance'
  if (organisation && tab !== 'mine') {
    pageHeading = 'Attendance History'
  }

  return (
    <>
      <PageHeader title={pageHeading} description={pageDescription} />

      {canClock ? (
        <div className="mb-6">
          <TodayAttendanceCard />
        </div>
      ) : null}

      {showPeopleFilters ? (
        <div role="group" aria-label="Today's attendance summary" className="mb-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border/90 bg-border/80 sm:grid-cols-4">
          {summaryMetrics.map((metric) => (
            <div key={metric.label} className="flex items-baseline justify-between gap-3 bg-card px-3.5 py-2">
              <span className="text-xs text-muted-foreground">{metric.label}</span>
              <span className="text-sm font-semibold tabular-nums">{metric.count}</span>
            </div>
          ))}
        </div>
      ) : null}

      {tab === 'records' || tab === 'mine' ? (
        <Card>
          <ListToolbar onClear={clearFilters} showClear={filtered}>
            {showPeopleFilters ? (
              <SearchBox key={searchResetCount} value={params.search} onChange={(value) => setFilter('search', value)} placeholder="Search name or ID" label="Search employees" />
            ) : null}
            <DateFilter id="from" label="From" value={params.from} onChange={(value) => setFilter('from', value)} />
            <DateFilter id="to" label="To" value={params.to} onChange={(value) => setFilter('to', value)} />
            <Button variant="ghost" aria-expanded={showMore} onClick={() => setShowMore(!showMore)}>
              <SlidersHorizontalIcon aria-hidden="true" />
              {showMore ? 'Fewer filters' : 'More filters'}
            </Button>
            {showMore ? (
              <FilterSelect
                id="attendance-status"
                label="Status"
                value={params.status}
                onChange={(value) => setFilter('status', value)}
                options={[
                  { value: '', label: 'All records' },
                  { value: 'open', label: 'Clocked in (open)' },
                  { value: 'closed', label: 'Completed' },
                ]}
              />
            ) : null}
            {showPeopleFilters && showMore ? (
              <FilterSelect
                id="attendance-employee"
                label="Employee"
                value={params.employeeId}
                onChange={(value) => setFilter('employeeId', value)}
                options={employeeOptions}
              />
            ) : null}
            {/* Department and Designation: HR / Super Admin only. */}
            {showMore && showPeopleFilters && organisation && can('departments:view') ? (
              <FilterSelect
                id="attendance-department"
                label="Department"
                value={params.departmentId}
                onChange={(value) => setFilter('departmentId', value)}
                options={departmentOptions}
              />
            ) : null}
            {showMore && showPeopleFilters && organisation && can('designations:view') ? (
              <FilterSelect
                id="attendance-designation"
                label="Designation"
                value={params.designationId}
                onChange={(value) => setFilter('designationId', value)}
                options={designationOptions}
              />
            ) : null}
            {/* Attendance Report: the same filters as the list (the backend keeps
                Employees and Department Heads to their own records). */}
            <div className="sm:ml-auto">
              <ExportButtons
                path="/attendance/export"
                params={{ ...params, ...peopleFilters }}
                fileName="attendance-report"
                disabled={rangeInvalid || waitsForOwnId}
              />
            </div>
          </ListToolbar>

          {rangeInvalid ? <EmptyState filtered title="Check the dates" text="The From date must be on or before the To date." /> : null}
          {waitsForOwnId && !own.known ? <LoadingRows /> : null}
          {waitsForOwnId && own.known ? <EmptyState title="No employee record" text="Your account has no employee record, so it has no attendance." /> : null}
          {isRangeValid && attendance.isLoading ? <LoadingRows /> : null}
          {isRangeValid && attendance.isError ? <ErrorState error={attendance.error} onRetry={attendance.refetch} /> : null}
          {isRangeValid && attendance.data && attendance.data.items.length === 0 ? <EmptyState filtered={filtered} title={emptyTitle} text={emptyText} /> : null}
          {isRangeValid && attendance.data && attendance.data.items.length > 0 ? (
            <div aria-busy={attendance.isFetching}>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    {/* Below 1024px the times, shift and correction move under the
                        employee (or under the date on your own list).
                        The Employee column: HR / Super Admin. */}
                    <TableHead className={showPeopleFilters ? 'hidden lg:table-cell' : undefined}>Date</TableHead>
                    {showPeopleFilters ? <TableHead>Employee</TableHead> : null}
                    <TableHead className="hidden lg:table-cell">Shift</TableHead>
                    <TableHead className="hidden lg:table-cell">Clock in</TableHead>
                    <TableHead className="hidden lg:table-cell">Clock out</TableHead>
                    <TableHead className="hidden lg:table-cell">Worked</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden lg:table-cell">Correction</TableHead>
                    {canCorrect ? <TableHead className="text-right">Action</TableHead> : null}
                  </TableRow>
                </TableHeader>
                <TableBody className={attendance.isFetching ? 'opacity-60' : undefined}>
                  {attendance.data.items.map((record) => (
                    <TableRow key={record.id}>
                      <TableCell className={showPeopleFilters ? 'hidden lg:table-cell font-medium' : 'font-medium'}>
                        {formatDate(record.workDate)}
                        {showPeopleFilters ? null : <AttendanceNote record={record} />}
                      </TableCell>
                      {showPeopleFilters ? (
                        <TableCell>
                          <span className="font-medium">{fullName(record.employee)}</span>
                          <span className="block text-xs text-muted-foreground">#{record.employee ? record.employee.employeeCode : ''}</span>
                          <AttendanceNote record={record} showDate />
                        </TableCell>
                      ) : null}
                      {/* The shift planned for that day ("—" = no shift or a day off). */}
                      <TableCell className="hidden lg:table-cell">{record.shift ? record.shift.name : '—'}</TableCell>
                      <TableCell className="hidden lg:table-cell tabular-nums">{formatTime(record.clockIn)}</TableCell>
                      <TableCell className="hidden lg:table-cell tabular-nums">{record.clockOut ? formatTime(record.clockOut) : '—'}</TableCell>
                      <TableCell className="hidden lg:table-cell tabular-nums">{formatMinutes(record.workedMinutes)}</TableCell>
                      <TableCell>
                        {/* Present / Late (older records have none), and Clocked in / Incomplete / Completed. */}
                        <div className="flex flex-wrap gap-1">
                          {record.status ? <DayStatusBadge status={record.status} /> : null}
                          <AttendanceStatusBadge record={record} />
                        </div>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell max-w-64 whitespace-normal">
                        {record.correctedBy ? (
                          <div>
                            <Badge variant="outline">Corrected by {fullName(record.correctedBy)}</Badge>
                            {record.correctionNote ? <p className="mt-1 text-xs text-muted-foreground">{record.correctionNote}</p> : null}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      {canCorrect ? (
                        <TableCell className="text-right">
                          <Button
                            variant="row"
                            size="icon-sm"
                            className="px-0"
                            onClick={() => setCorrecting(record)}
                            aria-label={'Correct attendance of ' + fullName(record.employee) + ' on ' + formatDate(record.workDate)}
                            title="Correct"
                          >
                            <PencilIcon aria-hidden="true" />
                          </Button>
                        </TableCell>
                      ) : null}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Pagination meta={attendance.data.meta} onPageChange={(page) => setFilter('page', page)} isFetching={attendance.isFetching} />
            </div>
          ) : null}
        </Card>
      ) : null}

      <CorrectAttendanceDialog record={correcting} onOpenChange={(open) => !open && setCorrecting(null)} />
    </>
  )
}
