import { PencilIcon } from 'lucide-react'
import { useState } from 'react'
import { ExportButtons } from '@/components/ExportButtons'
import { FilterSelect, ListToolbar } from '@/components/ListToolbar'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { AttendanceStatusBadge, DayStatusBadge } from '@/components/StatusBadges'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { SegmentedTabs } from '@/components/ui/tabs'
import { useSession } from '@/features/auth/useSession'
import { useListDepartmentsQuery } from '@/features/departments/departmentsApi'
import { useListEmployeesQuery } from '@/features/employees/employeesApi'
import { useOwnEmployee } from '@/features/profile/useOwnEmployee'
import { useListParams } from '@/hooks/useListParams'
import { formatDate, formatMinutes, formatTime, fullName } from '@/lib/format'
import { useListAttendanceQuery } from './attendanceApi'
import { CorrectAttendanceDialog } from './CorrectAttendanceDialog'
import { DailyStatusTable } from './DailyStatusTable'
import { TodayAttendanceCard } from './TodayAttendanceCard'

const DEFAULTS = { from: '', to: '', status: '', employeeId: '', departmentId: '', sort: '-workDate' }

function DateFilter({ id, label, value, onChange }) {
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-[13px] text-muted-foreground">
        {label}
      </label>
      <Input id={id} type="date" value={value} onChange={(event) => onChange(event.target.value)} className="w-auto" />
    </div>
  )
}

export default function AttendancePage() {
  const { can, scope } = useSession()
  const own = useOwnEmployee()
  const { params, setParam, clear } = useListParams(DEFAULTS)
  const [correcting, setCorrecting] = useState(null)
  // HR / Super Admin switch between three views:
  //   "records" - everyone's records (Organisation)
  //   "mine"    - only their own records (only when they have an employee record)
  //   "daily"   - one status per employee for one day
  const [tab, setTab] = useState('records')

  // The own employee record's id (HR staff can have one too), or null.
  let ownEmployeeId = null
  if (own.employee) {
    ownEmployeeId = own.employee.id
  }
  // The Employee and Department filters chosen on the Organisation tab.
  // "Mine" always shows only the own records, so it uses the own employee id
  // and no department.
  let employeeIdFilter = params.employeeId
  let departmentIdFilter = params.departmentId
  if (tab === 'mine' && ownEmployeeId) {
    employeeIdFilter = ownEmployeeId
    departmentIdFilter = ''
  }

  // Sending from > to would be refused by the backend; show it here instead.
  const rangeInvalid = Boolean(params.from && params.to && params.from > params.to)
  const attendance = useListAttendanceQuery(
    { ...params, limit: 15, employeeId: employeeIdFilter, departmentId: departmentIdFilter },
    { skip: rangeInvalid },
  )

  const organisation = scope === 'all'
  // The Employee and Department filters are only for HR / Super Admin (Organisation tab).
  const showPeopleFilters = organisation && tab === 'records'
  const employees = useListEmployeesQuery({ limit: 100, sort: 'employeeCode' }, { skip: !organisation })
  const departments = useListDepartmentsQuery({ limit: 100, sort: 'name' }, { skip: !organisation || !can('departments:view') })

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
  // Nobody corrects their own attendance, so "Mine" has no Correct buttons.
  const canCorrect = organisation && can('attendance:manage') && tab !== 'mine'
  const canClock = can('attendance:clock') && Boolean(own.employee)
  const filtered = Boolean(params.from || params.to || params.status || params.employeeId || params.departmentId)

  // Tab choices; "Mine" only when the user has an employee record.
  const tabOptions = [{ value: 'records', label: 'Organisation' }]
  if (ownEmployeeId) {
    tabOptions.push({ value: 'mine', label: 'Mine' })
  }
  tabOptions.push({ value: 'daily', label: 'Daily status' })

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

  return (
    <>
      <PageHeader
        title={organisation ? 'Attendance' : 'My Attendance'}
        description={organisation ? 'Daily attendance records for all employees.' : 'Your clock-in and clock-out history.'}
      />

      {canClock ? (
        <div className="mb-6">
          <TodayAttendanceCard />
        </div>
      ) : null}

      {/* Tabs switch between the views (HR / Super Admin only). */}
      {organisation ? <SegmentedTabs label="Attendance view" options={tabOptions} value={tab} onChange={setTab} className="mb-4" /> : null}

      {organisation && tab === 'daily' ? <DailyStatusTable /> : null}

      {tab === 'records' || tab === 'mine' ? (
      <Card>
        <ListToolbar onClear={() => clear(['from', 'to', 'status', 'employeeId', 'departmentId'])} showClear={filtered}>
          <DateFilter id="from" label="From" value={params.from} onChange={(value) => setParam('from', value)} />
          <DateFilter id="to" label="To" value={params.to} onChange={(value) => setParam('to', value)} />
          <FilterSelect
            id="attendance-status"
            label="Status"
            value={params.status}
            onChange={(value) => setParam('status', value)}
            options={[
              { value: '', label: 'All records' },
              { value: 'open', label: 'Clocked in (open)' },
              { value: 'closed', label: 'Completed' },
            ]}
          />
          {showPeopleFilters ? (
            <FilterSelect
              id="attendance-employee"
              label="Employee"
              value={params.employeeId}
              onChange={(value) => setParam('employeeId', value)}
              options={employeeOptions}
            />
          ) : null}
          {showPeopleFilters && can('departments:view') ? (
            <FilterSelect
              id="attendance-department"
              label="Department"
              value={params.departmentId}
              onChange={(value) => setParam('departmentId', value)}
              options={departmentOptions}
            />
          ) : null}
          <FilterSelect
            id="attendance-sort"
            label="Sort order"
            value={params.sort}
            onChange={(value) => setParam('sort', value)}
            options={[
              { value: '-workDate', label: 'Newest first' },
              { value: 'workDate', label: 'Oldest first' },
            ]}
            className="sm:ml-auto"
          />
          {/* Attendance Report: the same filters as the list (the backend keeps Employees to their own records). */}
          <ExportButtons
            path="/attendance/export"
            params={{ ...params, employeeId: employeeIdFilter, departmentId: departmentIdFilter }}
            fileName="attendance-report"
            disabled={rangeInvalid}
          />
        </ListToolbar>

        {rangeInvalid ? <EmptyState filtered title="Check the dates" text="The From date must be on or before the To date." /> : null}
        {isRangeValid && attendance.isLoading ? <LoadingRows /> : null}
        {isRangeValid && attendance.isError ? <ErrorState error={attendance.error} onRetry={attendance.refetch} /> : null}
        {isRangeValid && attendance.data && attendance.data.items.length === 0 ? <EmptyState filtered={filtered} title={emptyTitle} text={emptyText} /> : null}
        {isRangeValid && attendance.data && attendance.data.items.length > 0 ? (
          <div aria-busy={attendance.isFetching}>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Date</TableHead>
                  {organisation ? <TableHead>Employee</TableHead> : null}
                  {/* Shift, Worked and Correction are hidden on phones. */}
                  <TableHead className="hidden md:table-cell">Shift</TableHead>
                  <TableHead>Clock in</TableHead>
                  <TableHead>Clock out</TableHead>
                  <TableHead className="hidden md:table-cell">Worked</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden md:table-cell">Correction</TableHead>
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
                    <TableCell className="font-medium">{formatDate(record.workDate)}</TableCell>
                    {organisation ? (
                      <TableCell>
                        <span className="font-medium">{fullName(record.employee)}</span>
                        <span className="block text-xs text-muted-foreground">#{record.employee ? record.employee.employeeCode : ''}</span>
                      </TableCell>
                    ) : null}
                    {/* The shift planned for that day ("—" = no shift or a day off). */}
                    <TableCell className="hidden md:table-cell">{record.shift ? record.shift.name : '—'}</TableCell>
                    <TableCell className="tabular-nums">{formatTime(record.clockIn)}</TableCell>
                    <TableCell className="tabular-nums">{record.clockOut ? formatTime(record.clockOut) : '—'}</TableCell>
                    <TableCell className="hidden md:table-cell tabular-nums">{formatMinutes(record.workedMinutes)}</TableCell>
                    <TableCell>
                      {/* Present / Late (older records have none), and Clocked in / Incomplete / Completed. */}
                      <div className="flex flex-wrap gap-1">
                        {record.status ? <DayStatusBadge status={record.status} /> : null}
                        <AttendanceStatusBadge record={record} />
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell max-w-64 whitespace-normal">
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
                          <span className="sr-only md:not-sr-only">Correct</span>
                        </Button>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination meta={attendance.data.meta} onPageChange={(page) => setParam('page', page)} isFetching={attendance.isFetching} />
          </div>
        ) : null}
      </Card>
      ) : null}

      <CorrectAttendanceDialog record={correcting} onOpenChange={(open) => !open && setCorrecting(null)} />
    </>
  )
}
