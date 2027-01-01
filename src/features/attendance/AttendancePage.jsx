
// Main purpose: Employee-এর attendance history, today's summary এবং clock controls দেখায়।

import { PencilIcon } from 'lucide-react'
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

// Default filters: URL-এর মধ্যে attendance list-এর filter values রাখা হয়।
const DEFAULTS = { search: '', from: '', to: '', status: '', employeeId: '', departmentId: '', designationId: '' }

// DateFilter: From এবং To date select করার input দেখায়************************************************।
function DateFilter({ id, label, value, onChange }) {
  return (
    <div className="flex min-w-0 flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-2">
      <label htmlFor={id} className="text-[13px] text-muted-foreground">
        {label}
      </label>
      <Input id={id} type="date" value={value} onChange={(event) => onChange(event.target.value)} className="w-full min-w-0 sm:w-auto" />
    </div>
  )
}

// AttendanceNote: ছোট screen-এ table-এর hidden details এক লাইনে দেখায়।
function AttendanceNote({ record, showDate = false }) {
  let text = 'In ' + formatTime(record.clockIn)
  text = text + ' · Out ' + (record.clockOut ? formatTime(record.clockOut) : '—')
  text = text + ' · Worked ' + formatMinutes(record.workedMinutes)
  text = text + ' · ' + (record.shift ? record.shift.name : 'No shift')

  // showDate true হলে attendance date-টিও দেখায়।
  if (showDate) {
    text = formatDate(record.workDate) + ' · ' + text
  }

  // Attendance correct করা হলে কে করেছে এবং note থাকলে সেটাও দেখায়*************************।
  if (record.correctedBy) {
    text = text + ' · Corrected by ' + fullName(record.correctedBy)
    if (record.correctionNote) {
      text = text + ': ' + record.correctionNote
    }
  }

  return <TableCellNote className="font-normal">{text}</TableCellNote>
}

// (employee ) personal true হলে শুধু logged-in employee-এর attendance দেখায়********************************.
// Department Head-এর My Attendance page-এও এই component ব্যবহার হয়।
export default function AttendancePage({ personal = false }) {
  const { can, scope, isSuperAdmin } = useSession()
  const own = useOwnEmployee()
  const { params, searchParams, setSearchParams } = useListParams(DEFAULTS)
  const [correcting, setCorrecting] = useState(null)

  // Clear filters করলে SearchBox নতুন করে empty হয় ***********************।
  const [searchResetCount, setSearchResetCount] = useState(0)

  // scope all হলে HR / Super Admin সবার attendance দেখতে পারে।
  // Employee এবং Department Head শুধু নিজের attendance দেখতে পারে।
  const organisation = scope === 'all' && !personal
  const seesOthers = organisation

  // Logged-in user-এর Employee record-এর ID বের করে।
  let ownEmployeeId = null
  if (own.employee) {
    ownEmployeeId = own.employee.id
  }

  // HR address bar-এর view parameter দিয়ে Records এবং Mine switch করতে পারে।
  // records = সবার attendance history.
  // mine = শুধু নিজের attendance history.
  // Super Admin-এর জন্য শুধু Attendance History view থাকে।
  const viewInAddress = searchParams.get('view')
  let tab = 'records'
  if (personal) {
    tab = 'mine'
  } else if (organisation && !isSuperAdmin && viewInAddress === 'mine' && !(own.known && ownEmployeeId === null)) {
    tab = 'mine'
  }

  // Records view-তে employee, department, designation এবং name দিয়ে filter করা যায়***********।
  // Mine view-তে শুধু নিজের Employee ID দিয়ে records খোঁজা হয়।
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
  // একই filters attendance list এবং EXPORT দুটোতেই পাঠানো হয়।********************************
  const peopleFilters = { employeeId: employeeIdFilter, departmentId: departmentIdFilter, designationId: designationIdFilter, search: searchFilter }
  
  // ********** DATE RANGE VALIDATION + API REQUEST START **********

  // URL থেকে পাওয়া From এবং To date compare করে।
  // From date, To date-এর পরে হলে rangeInvalid true হয়।
  // YYYY-MM-DD format হওয়ায় date string compare করা যায়।
  const rangeInvalid = Boolean(params.from && params.to && params.from > params.to)

  // Mine view-তে নিজের Employee ID না পাওয়া পর্যন্ত list request অপেক্ষা করে।
  const waitsForOwnId = tab === 'mine' && ownEmployeeId === null

  // Date range ভুল হলে RTK Query attendance API request পাঠায় না। 
  // এটা backend API-তে request পাঠিয়ে attendance records আনে।
  const attendance = useListAttendanceQuery({ ...params, limit: 15, ...peopleFilters }, { skip: rangeInvalid || waitsForOwnId })


  // ********** DATE RANGE VALIDATION + API REQUEST END *******************


  // Employee, Department এবং Designation filters শুধু HR / Super Admin-এর Records view-তে থাকে।
  const showPeopleFilters = organisation && tab === 'records'

  // Filter dropdown-এর জন্য employee, department এবং designation data আনা হয়।
  const employees = useListEmployeesQuery({ limit: 100, sort: 'employeeCode' }, { skip: !organisation })
  const departments = useListDepartmentsQuery({ limit: 100, sort: 'name' }, { skip: !organisation || !can('departments:view') })
  const designations = useListDesignationsQuery({ limit: 100, sort: 'name' }, { skip: !organisation || !can('designations:view') })

  // আজকের attendance status থেকে চারটি summary count তৈরি করে।
  // Approved leave-এ থাকা employee-দের Away হিসেবে দেখায়।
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

  // Summary card-এ label এবং count দেখানোর জন্য data তৈরি করে ********************************
  const summaryMetrics = [
    { label: 'Not clocked in', count: dailySummary.data ? summaryCounts.notClockedIn : '—' },
    { label: 'Missing clock-out', count: dailySummary.data ? summaryCounts.missingClockOut : '—' },
    { label: 'Clocked in', count: dailySummary.data ? summaryCounts.clockedIn : '—' },
    { label: 'Away', count: dailySummary.data ? summaryCounts.away : '—' },
  ]

  // Employee dropdown-এর options তৈরি করে********************************।
  const employeeOptions = [{ value: '', label: 'All employees' }]
  if (employees.data) {
    for (const employee of employees.data.items) {
      employeeOptions.push({ value: employee.id, label: '#' + employee.employeeCode + ' ' + fullName(employee) })
    }
  }

  // Department dropdown-এর options তৈরি করে******************************।
  const departmentOptions = [{ value: '', label: 'All departments' }]
  if (departments.data) {
    for (const department of departments.data.items) {
      departmentOptions.push({ value: department.id, label: department.name })
    }
  }

  // Designation dropdown-এর options তৈরি করে******************************।
  // একই designation একাধিক department-এ থাকতে পারে, তাই department name-ও দেখায়।
  const designationOptions = [{ value: '', label: 'All designations' }]
  if (designations.data) {
    for (const designation of designations.data.items) {
      designationOptions.push({ value: designation.id, label: designationLabel(designation.department, designation) })
    }
  }

  // HR / Super Admin অন্য employee-এর attendance correct করতে পারে*************।
  // নিজের attendance নিজে correct করার button দেখায় না।
  const canCorrect = organisation && can('attendance:manage') && tab !== 'mine'

  // নিজের attendance clock-in করার permission থাকলে clock card দেখায়***************।
  const canClock = can('attendance:clock') && Boolean(own.employee) && (!seesOthers || tab === 'mine')

  // কোনো filter ব্যবহার করা হয়েছে কি না check করে।
  const filtered = Boolean(params.search || params.from || params.to || params.status || params.employeeId || params.departmentId || params.designationId)

  // ********** FILTER CHANGE + URL UPDATE START **********

  // একটি filter-এর value update করে এবং page 1 থেকে list দেখায়।
  function setFilter(key, value) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.set('view', tab)

        // Value empty হলে URL থেকে সেই filter remove করে।
        if (value === '' || value === DEFAULTS[key]) {
          next.delete(key)
        } else {
          next.set(key, value)
        }

        // Filter change হলে আবার page 1 থেকে শুরু করে।
        if (key !== 'page') {
          next.delete('page')
        }
        return next
      },
      { replace: true },
    )
  }

  // সব filters clear করে এবং SearchBox reset করে**************************************।
  function clearFilters() {
    setSearchParams({ view: tab }, { replace: true })
    setSearchResetCount((count) => count + 1)
  }

  // ============================================================
  // ********** FILTER CHANGE + URL UPDATE END ******************
  // ============================================================

  // Date range valid হলে attendance list দেখানো যাবে।
  const isRangeValid = !rangeInvalid

  // Attendance list empty হলে কোন message দেখাবে তা ঠিক করে********************************।
  let emptyTitle = 'No attendance records yet'
  let emptyText = 'Records appear when employees clock in.'
  if (filtered) {
    emptyTitle = 'No matching records'
    emptyText = 'Try other dates or clear the filters.'
  } else if (canClock) {
    emptyText = 'Records appear after you clock in.'
  }

  // Page title-এর নিচে কোন description দেখাবে তা ঠিক করে*******          2 ধরনের পেজের জন্য।
  let pageDescription = 'Your clock-in and clock-out history.'
  if (organisation && tab !== 'mine') {
    pageDescription = 'Where everyone is today, and all earlier records.'
  }

  // HR / Super Admin-এর Records view-তে Attendance History title দেখায়।   2 ধরনের পেজের জন্য।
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

            {/* ====================================================== */}
            {/* ********** DATE INPUT + FILTER UPDATE START ********** */}
            {/* ====================================================== */}

            {/* From date change হলে setFilter('from', value) call হয়। */}
            <DateFilter id="from" label="From" value={params.from} onChange={(value) => setFilter('from', value)} />

            {/* To date change হলে setFilter('to', value) call হয়। */}
            <DateFilter id="to" label="To" value={params.to} onChange={(value) => setFilter('to', value)} />

            {/* ====================================================== */}
            {/* ********** DATE INPUT + FILTER UPDATE END ************ */}
            {/* ====================================================== */}

            {/* Status filter****** এখন সবসময় visible থাকবে***************। */}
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

            {/* Employee filter শুধু HR / Super Admin-এর Records view-তে দেখায়। */}
            {showPeopleFilters ? (
              <FilterSelect
                id="attendance-employee"
                label="Employee"
                value={params.employeeId}
                onChange={(value) => setFilter('employeeId', value)}
                options={employeeOptions}
              />
            ) : null}

            {/* Department filter শুধু permission থাকলে দেখায়। */}
            {showPeopleFilters && can('departments:view') ? (
              <FilterSelect
                id="attendance-department"
                label="Department"
                value={params.departmentId}
                onChange={(value) => setFilter('departmentId', value)}
                options={departmentOptions}
              />
            ) : null}

            {/* Designation filter শুধু permission থাকলে দেখায়। */}
            {showPeopleFilters && can('designations:view') ? (
              <FilterSelect
                id="attendance-designation"
                label="Designation"
                value={params.designationId}
                onChange={(value) => setFilter('designationId', value)}
                options={designationOptions}
              />
            ) : null}

            {/* ====================================================== */}
            {/* ********** EXPORT VALIDATION START ********** */}
            {/* ====================================================== */}

            {/* Date range ভুল হলে attendance report export বন্ধ থাকে। */}
            <div className="sm:ml-auto">
              <ExportButtons
                path="/attendance/export"
                params={{ ...params, ...peopleFilters }}
                fileName="attendance-report"
                label="Export Here"
                disabled={rangeInvalid || waitsForOwnId}
              />
            </div>

            {/* ====================================================== */}
            {/* ********** EXPORT VALIDATION END ************ */}
            {/* ====================================================== */}
          </ListToolbar>

          {/* ====================================================== */}
          {/* ********** INVALID DATE ERROR + RESULT CONTROL START ********** */}
          {/* ====================================================== */}

          {/* From date, To date-এর পরে হলে error দেখায়। */}
          {rangeInvalid ? <EmptyState filtered title="Check the dates" text="The From date must be on or before the To date." /> : null}

          {/* Invalid date হলে attendance loading এবং records দেখানো হবে না। */}
          {waitsForOwnId && !own.known ? <LoadingRows /> : null}
          {waitsForOwnId && own.known ? <EmptyState title="No employee record" text="Your account has no employee record, so it has no attendance." /> : null}
          {isRangeValid && attendance.isLoading ? <LoadingRows /> : null}
          {isRangeValid && attendance.isError ? <ErrorState error={attendance.error} onRetry={attendance.refetch} /> : null}
          {isRangeValid && attendance.data && attendance.data.items.length === 0 ? <EmptyState filtered={filtered} title={emptyTitle} text={emptyText} /> : null}

          {/* Date range valid হলে তবেই attendance table এবং records দেখায়। */}
          {isRangeValid && attendance.data && attendance.data.items.length > 0 ? (
            <div aria-busy={attendance.isFetching}>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    {/* ছোট screen-এ time, shift এবং correction details নিচের line-এ দেখায়****************। */}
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

                      {/* ওই দিনের assigned shift না থাকলে — দেখায়**********। */}
                      <TableCell className="hidden lg:table-cell">{record.shift ? record.shift.name : '—'}</TableCell>
                      <TableCell className="hidden lg:table-cell tabular-nums">{formatTime(record.clockIn)}</TableCell>
                      <TableCell className="hidden lg:table-cell tabular-nums">{record.clockOut ? formatTime(record.clockOut) : '—'}</TableCell>
                      <TableCell className="hidden lg:table-cell tabular-nums">{formatMinutes(record.workedMinutes)}</TableCell>
                      <TableCell>
                        {/* Attendance-এর day status এবং clock status badge দেখায়। */}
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

          {/* ====================================================== */}
          {/* ********** INVALID DATE ERROR + RESULT CONTROL END ************ */}
          {/* ====================================================== */}
        </Card>
      ) : null}

      <CorrectAttendanceDialog record={correcting} onOpenChange={(open) => !open && setCorrecting(null)} />
    </>
  )
}
