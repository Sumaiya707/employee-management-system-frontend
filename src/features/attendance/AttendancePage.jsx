import { PencilIcon, SlidersHorizontalIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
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
import { SegmentedTabs } from '@/components/ui/tabs'
import { useSession } from '@/features/auth/useSession'
import { useListDepartmentsQuery } from '@/features/departments/departmentsApi'
import { useListDesignationsQuery } from '@/features/designations/designationsApi'
import { useListEmployeesQuery } from '@/features/employees/employeesApi'
import { useOwnEmployee } from '@/features/profile/useOwnEmployee'
import { useListParams } from '@/hooks/useListParams'
import { addDays, todayInBangladesh } from '@/lib/calendarDates'
import { designationLabel, formatDate, formatMinutes, formatTime, fullName } from '@/lib/format'
import { useListAttendanceQuery } from './attendanceApi'
import { CorrectAttendanceDialog } from './CorrectAttendanceDialog'
import { DailyStatusBoard } from './DailyStatusBoard'
import { TodayAttendanceCard } from './TodayAttendanceCard'

const DEFAULTS = { search: '', from: '', to: '', status: '', employeeId: '', departmentId: '', designationId: '', sort: '-workDate' }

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
export default function AttendancePage({ personal = false }) {
  const { can, scope } = useSession()
  const own = useOwnEmployee()
  const { params, searchParams, setSearchParams } = useListParams(DEFAULTS)
  const [correcting, setCorrecting] = useState(null)
  // Used as the search box key: "Clear filters" adds 1, which gives a fresh, empty box.
  const [searchResetCount, setSearchResetCount] = useState(0)

  // Who sees more than their own records?
  //   organisation - HR / Super Admin (scope "all"): everyone's records
  //   team         - Department Head (scope "department"): their current team's
  //                  records (the backend decides who is in the team)
  // On /my-attendance both are false: only the own records.
  const organisation = scope === 'all' && !personal
  const team = scope === 'department' && !personal
  const seesOthers = organisation || team

  // The own employee record's id (HR staff can have one too), or null.
  let ownEmployeeId = null
  if (own.employee) {
    ownEmployeeId = own.employee.id
  }

  // HR / Super Admin and Department Heads switch between these views. The choice is
  // in the address bar (?view=daily), so links can open a view and reloading keeps it.
  //   "records" - the history: everyone's records, or a head's team records
  //   "mine"    - HR / Super Admin: only their own records (needs an employee record)
  //   "daily"   - one status per employee for one day (a head: only the team)
  const viewInAddress = searchParams.get('view')
  let tab = 'records'
  if (personal) {
    tab = 'mine'
  } else if (seesOthers && viewInAddress === 'daily') {
    tab = 'daily'
  } else if (organisation && viewInAddress === 'mine' && !(own.known && ownEmployeeId === null)) {
    tab = 'mine'
  } else if (seesOthers && searchParams.size === 0) {
    // The page starts with today's status. (A link with filters opens the records.)
    tab = 'daily'
  }
  // The people filters chosen on the Organisation tab: search, employee,
  // department and designation. "Mine" always shows only the own records,
  // so it uses the own employee id and none of the other people filters.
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
  const attendance = useListAttendanceQuery({ ...params, limit: 15, ...peopleFilters }, { skip: rangeInvalid || waitsForOwnId || tab === 'daily' })

  // Search and Employee: HR / Super Admin (Organisation tab) and Department Heads (Team tab).
  // Department and Designation: only HR / Super Admin.
  const showPeopleFilters = seesOthers && tab === 'records'
  // The Employee filter choices: everyone (HR / Super Admin), or a head's team
  // (the backend answers a Department Head with their team only).
  const employees = useListEmployeesQuery({ limit: 100, sort: 'employeeCode' }, { skip: !seesOthers })
  const departments = useListDepartmentsQuery({ limit: 100, sort: 'name' }, { skip: !organisation || !can('departments:view') })
  const designations = useListDesignationsQuery({ limit: 100, sort: 'name' }, { skip: !organisation || !can('designations:view') })

  // Choices for the Employee filter: "All employees" (or "Whole team"), then every
  // employee or team member (up to 100).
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
  // Clocking in is personal: never on the organisation's or the team's views.
  const canClock = can('attendance:clock') && Boolean(own.employee) && (!seesOthers || tab === 'mine')
  const filtered = Boolean(params.search || params.from || params.to || params.status || params.employeeId || params.departmentId || params.designationId)

  // "Records and history" opens with the last filters gone, on page 1.
  function chooseTab(value) {
    setSearchParams({ view: value }, { replace: true })
  }

  // Sets From and To together.
  function chooseDates(from, to) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.set('from', from)
        next.set('to', to)
        next.delete('page')
        return next
      },
      { replace: true },
    )
  }

  // This month: from the 1st to today. Last month: from the 1st to its last day.
  const today = todayInBangladesh()
  const thisMonthStart = today.slice(0, 8) + '01'
  const lastMonthEnd = addDays(thisMonthStart, -1)
  const lastMonthStart = lastMonthEnd.slice(0, 8) + '01'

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

  // Tab choices; "My attendance" only when the user has an employee record
  // (a Department Head has a page of their own for it).
  const tabOptions = [
    { value: 'daily', label: 'Daily status' },
    { value: 'records', label: 'Records and history' },
  ]
  if (organisation && ownEmployeeId) {
    tabOptions.push({ value: 'mine', label: 'My attendance' })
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
  } else if (team) {
    pageDescription = 'The attendance of your department. HR corrects mistakes.'
  }

  let pageHeading = 'My Attendance'
  if (organisation && tab !== 'mine') {
    pageHeading = 'Attendance'
  } else if (team) {
    pageHeading = 'Team Attendance'
  }

  return (
    <>
      <PageHeader title={pageHeading} description={pageDescription} />

      {/* Tabs switch between the views (HR / Super Admin and Department Heads). */}
      {seesOthers ? <SegmentedTabs label="Attendance view" options={tabOptions} value={tab} onChange={chooseTab} className="mb-4" /> : null}

      {canClock ? (
        <div className="mb-6">
          <TodayAttendanceCard />
        </div>
      ) : null}

      {seesOthers && tab === 'daily' ? <DailyStatusBoard /> : null}

      {tab === 'records' || tab === 'mine' ? (
        <Card>
          <ListToolbar onClear={clearFilters} showClear={filtered}>
            {showPeopleFilters ? (
              <SearchBox key={searchResetCount} value={params.search} onChange={(value) => setFilter('search', value)} placeholder="Search name or ID" label="Search employees" />
            ) : null}
            <DateFilter id="from" label="From" value={params.from} onChange={(value) => setFilter('from', value)} />
            <DateFilter id="to" label="To" value={params.to} onChange={(value) => setFilter('to', value)} />
            <Button variant="outline" onClick={() => chooseDates(thisMonthStart, today)}>
              This month
            </Button>
            <Button variant="outline" onClick={() => chooseDates(lastMonthStart, lastMonthEnd)}>
              Last month
            </Button>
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
            {/* Department and Designation: HR / Super Admin only (a head's team is one department). */}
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
            <FilterSelect
              id="attendance-sort"
              label="Sort order"
              value={params.sort}
              onChange={(value) => setFilter('sort', value)}
              options={[
                { value: '-workDate', label: 'Newest first' },
                { value: 'workDate', label: 'Oldest first' },
              ]}
              className="sm:ml-auto"
            />
            {/* Attendance Report: the same filters as the list (the backend keeps Employees to their own
                records, and a Department Head to their own and their team's). */}
            <ExportButtons
              path="/attendance/export"
              params={{ ...params, ...peopleFilters }}
              fileName="attendance-report"
              disabled={rangeInvalid || waitsForOwnId}
            />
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
                        The Employee column: HR / Super Admin and Department Heads. */}
                    <TableHead className={showPeopleFilters ? 'hidden lg:table-cell' : undefined}>Date</TableHead>
                    {showPeopleFilters ? <TableHead>Employee</TableHead> : null}
                    <TableHead className="hidden lg:table-cell">Shift</TableHead>
                    <TableHead className="hidden lg:table-cell">Clock in</TableHead>
                    <TableHead className="hidden lg:table-cell">Clock out</TableHead>
                    <TableHead className="hidden lg:table-cell">Worked</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden lg:table-cell">Correction</TableHead>
                    {canCorrect ? (
                      <TableHead>
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    ) : null}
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
                          {/* A head's records also contain their own. */}
                          {team && record.employee && record.employee.id === ownEmployeeId ? (
                            <Link to="/my-attendance" className="ml-2">
                              <Badge variant="outline">You</Badge>
                            </Link>
                          ) : null}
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
                          <Button variant="row" size="sm" onClick={() => setCorrecting(record)} aria-label={'Correct attendance of ' + fullName(record.employee) + ' on ' + formatDate(record.workDate)}>
                            <PencilIcon aria-hidden="true" />
                            <span className="sr-only lg:not-sr-only">Correct</span>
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
