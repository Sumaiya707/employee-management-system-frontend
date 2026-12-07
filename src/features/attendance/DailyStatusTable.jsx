// "Daily status" tab of the Attendance page (HR / Super Admin only).
// One row per enabled employee for one chosen day (GET /api/attendance/daily):
// Present, Late, Clocked in, Incomplete, On leave, Holiday, Not scheduled,
// Absent, or Not clocked in yet. The backend works these out when asked
// (nothing is stored); the rules are explained in DAY_STATUS_LABELS (lib/format.js).
import { useState } from 'react'
import { FilterSelect } from '@/components/ListToolbar'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { DayStatusBadge } from '@/components/StatusBadges'
import { Alert } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableCellNote, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useSession } from '@/features/auth/useSession'
import { useListDepartmentsQuery } from '@/features/departments/departmentsApi'
import { formatDate, formatTime, fullName, shiftTimeText } from '@/lib/format'
import { useGetDailyStatusQuery } from './attendanceApi'

export function DailyStatusTable() {
  const { can } = useSession()
  // '' = today (the backend uses its own "today" in the company time zone).
  const [date, setDate] = useState('')
  // '' = all departments.
  const [departmentId, setDepartmentId] = useState('')
  const [page, setPage] = useState(1)
  const daily = useGetDailyStatusQuery({ date: date, departmentId: departmentId, page: page, limit: 15 })

  // The Department filter is shown only to users who may see departments.
  const canViewDepartments = can('departments:view')
  const departments = useListDepartmentsQuery({ limit: 100, sort: 'name' }, { skip: !canViewDepartments })
  // Choices for the Department filter: "All departments", then every department.
  const departmentOptions = [{ value: '', label: 'All departments' }]
  if (departments.data) {
    for (const department of departments.data.items) {
      departmentOptions.push({ value: department.id, label: department.name })
    }
  }

  return (
    <Card>
      <div className="flex flex-col gap-2 border-b p-4 sm:flex-row sm:items-center">
        <label htmlFor="daily-date" className="text-[13px] text-muted-foreground">
          Day
        </label>
        <Input
          id="daily-date"
          type="date"
          value={date}
          onChange={(event) => {
            setDate(event.target.value)
            setPage(1)
          }}
          className="w-auto"
        />
        {daily.data ? <span className="text-sm text-muted-foreground">{formatDate(daily.data.date)}</span> : null}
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

      {/* isHoliday = a holiday for EVERYONE. A religion's holiday is shown only in
          the rows of that religion's employees (status "Holiday"). */}
      {daily.data && daily.data.isHoliday ? (
        <div className="p-4 pb-0">
          <Alert>This day is a holiday for everyone: nobody is Late or Absent.</Alert>
        </div>
      ) : null}

      {daily.isLoading ? <LoadingRows /> : null}
      {daily.isError ? <ErrorState error={daily.error} onRetry={daily.refetch} /> : null}
      {daily.data && daily.data.items.length === 0 ? (
        departmentId ? (
          <EmptyState filtered title="No matching employees" text="No employees in this department had joined by this day." />
        ) : (
          <EmptyState title="No employees" text="Enabled employees who had joined by this day appear here." />
        )
      ) : null}
      {daily.data && daily.data.items.length > 0 ? (
        <div aria-busy={daily.isFetching}>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Employee</TableHead>
                {/* Below 1024px Shift, Clock in and Clock out move under the employee. */}
                <TableHead className="hidden lg:table-cell">Shift</TableHead>
                <TableHead className="hidden lg:table-cell">Clock in</TableHead>
                <TableHead className="hidden lg:table-cell">Clock out</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className={daily.isFetching ? 'opacity-60' : undefined}>
              {daily.data.items.map((row) => (
                <TableRow key={row.employee.id}>
                  <TableCell>
                    <span className="font-medium">{fullName(row.employee)}</span>
                    <span className="block text-xs text-muted-foreground">#{row.employee.employeeCode}</span>
                    {/* Phones and tablets: shift and clock times. */}
                    <TableCellNote>
                      {(row.shift ? row.shift.name + ' ' + shiftTimeText(row.shift) : 'No shift') + ' · In ' + formatTime(row.clockIn) + ' · Out ' + formatTime(row.clockOut)}
                    </TableCellNote>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    {row.shift ? (
                      <div>
                        <span className="font-medium">{row.shift.name}</span>
                        <span className="block text-xs text-muted-foreground tabular-nums">{shiftTimeText(row.shift)}</span>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell tabular-nums">{formatTime(row.clockIn)}</TableCell>
                  <TableCell className="hidden lg:table-cell tabular-nums">{formatTime(row.clockOut)}</TableCell>
                  <TableCell>
                    <DayStatusBadge status={row.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination meta={daily.data.meta} onPageChange={setPage} isFetching={daily.isFetching} />
        </div>
      ) : null}
    </Card>
  )
}
