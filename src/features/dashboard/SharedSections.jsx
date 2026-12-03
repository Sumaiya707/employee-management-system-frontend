// Dashboard sections used by BOTH the Super Admin and the HR dashboards.
// Keeping them here means each section is written only once.
// Every number comes from GET /api/dashboard (services/dashboard.service.js).
import { CalendarCheckIcon, CalendarClockIcon, CircleCheckIcon, ClockIcon, LogInIcon, PlaneIcon } from 'lucide-react'
import { formatDate } from '@/lib/format'
import { SectionCard, StatCard, StatGrid } from './cards'
import { CountBarChart } from './charts'

// Today's attendance of everyone who still works here (data.todayAttendance).
// Every person is in at most ONE of the last four cards; "Clocked in" is the
// total of "Still working" + "Finished". People with no shift today, or on one of
// their holidays (for everyone or for their religion), are not counted as
// "Not clocked in yet".
export function TodayAttendanceSection({ attendance }) {
  let description = formatDate(attendance.date)
  // isHoliday = today is a holiday for EVERYONE (a religion's holiday is not shown here).
  if (attendance.isHoliday) {
    description = description + ' · Holiday'
  }

  return (
    <SectionCard title="Today's attendance" description={description}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Clocked in" value={attendance.clockedIn} icon={LogInIcon} to="/attendance" hint="Still working + finished" />
        <StatCard label="Still working" value={attendance.stillWorking} icon={ClockIcon} hint="Not clocked out yet" />
        <StatCard label="Finished" value={attendance.finished} icon={CircleCheckIcon} hint="Clocked in and out" />
        <StatCard label="On leave" value={attendance.onLeave} icon={PlaneIcon} hint="Approved leave, no clock-in" />
        <StatCard label="Not clocked in yet" value={attendance.notClockedInYet} icon={CalendarClockIcon} hint="Expected to work today" />
      </div>
    </SectionCard>
  )
}

// How many leave REQUESTS were approved during this month (data.approvedLeaveThisMonth).
export function ApprovedLeaveSection({ approvedLeave }) {
  return (
    <StatGrid className="sm:grid-cols-1 xl:grid-cols-1">
      <StatCard label="Approved leave this month" value={approvedLeave.count} icon={CalendarCheckIcon} to="/leave" hint="Requests approved this month" />
    </StatGrid>
  )
}

// Employees who still work here, per department (data.employeesByDepartment).
// The rows are already in the chart's shape after renaming name -> label, count -> value.
export function DepartmentSection({ departments }) {
  const rows = []
  for (const department of departments) {
    rows.push({ label: department.name, value: department.count })
  }

  return (
    <SectionCard title="Employees by department" description="Active employees (not Resigned or Terminated)">
      <CountBarChart rows={rows} caption="Active employees per department" />
    </SectionCard>
  )
}
