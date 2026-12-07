// Dashboard sections used by BOTH the Super Admin and the HR dashboards.
// Keeping them here means each section is written only once.
// Every number comes from GET /api/dashboard (services/dashboard.service.js).
import { CalendarCheckIcon, CalendarClockIcon, CircleCheckIcon, ClockIcon, LogInIcon, PlaneIcon, UsersIcon } from 'lucide-react'
import { formatDate } from '@/lib/format'
import { SectionCard, StatItem, StatStrip, StatTile } from './cards'
import { CountBarChart } from './charts'

// Today's attendance of everyone who still works here (data.todayAttendance).
// Every person is in at most ONE of the last four numbers; "Clocked in" is the
// total of "Still working" + "Finished". People with no shift today, or on one of
// their holidays (for everyone or for their religion), are not counted as
// "Not clocked in yet".
//   title  "Attendance today" (Super Admin) or "Organisation attendance today" (HR)
export function TodayAttendanceSection({ attendance, title }) {
  let description = formatDate(attendance.date)
  // isHoliday = today is a holiday for EVERYONE (a religion's holiday is not shown here).
  if (attendance.isHoliday) {
    description = description + ' · Holiday'
  }

  return (
    <StatStrip title={title} description={description} gridClassName="grid-cols-2 xl:grid-cols-5">
      <StatItem label="Clocked in" value={attendance.clockedIn} icon={LogInIcon} to="/attendance" hint="Still working + finished" />
      <StatItem label="Still working" value={attendance.stillWorking} icon={ClockIcon} hint="Not clocked out yet" />
      <StatItem label="Finished" value={attendance.finished} icon={CircleCheckIcon} hint="Clocked in and out" />
      <StatItem label="On leave" value={attendance.onLeave} icon={PlaneIcon} hint="Approved leave, no clock-in" />
      {/* The fifth number fills the whole last row on smaller screens. */}
      <StatItem label="Not clocked in yet" value={attendance.notClockedInYet} icon={CalendarClockIcon} hint="Expected to work today" className="col-span-2 xl:col-span-1" />
    </StatStrip>
  )
}

// How many leave REQUESTS were approved during this month (data.approvedLeaveThisMonth).
export function ApprovedLeaveTile({ approvedLeave }) {
  return <StatTile label="Approved leave this month" value={approvedLeave.count} icon={CalendarCheckIcon} to="/leave" hint="Requests approved this month" />
}

// The total of the department chart: everyone not Resigned or Terminated,
// so status Active or On leave (data.employeesByDepartment).
export function CurrentEmployeesTile({ departments }) {
  let total = 0
  for (const department of departments) {
    total = total + department.count
  }
  return <StatTile label="Current employees" value={total} icon={UsersIcon} hint="Active or on leave" />
}

// Employees who still work here, per department (data.employeesByDepartment).
// The rows are already in the chart's shape after renaming name -> label, count -> value.
export function DepartmentSection({ departments }) {
  const rows = []
  for (const department of departments) {
    rows.push({ label: department.name, value: department.count })
  }

  return (
    <SectionCard title="Employees by department" description="Current employees: active or on leave (not Resigned or Terminated)">
      <CountBarChart rows={rows} caption="Current employees per department" />
    </SectionCard>
  )
}

// The department chart with the two number tiles beside it (Super Admin and HR).
// On wide screens the tiles stand in a column on the right; on smaller
// screens they sit side by side under the chart.
export function PeopleOverview({ data }) {
  const hasTiles = data.approvedLeaveThisMonth || data.employeesByDepartment

  return (
    <div className="grid gap-4 xl:grid-cols-3">
      {data.employeesByDepartment ? (
        <div className="xl:col-span-2">
          <DepartmentSection departments={data.employeesByDepartment} />
        </div>
      ) : null}
      {hasTiles ? (
        <div className="grid content-start gap-4 sm:grid-cols-2 xl:grid-cols-1">
          {data.employeesByDepartment ? <CurrentEmployeesTile departments={data.employeesByDepartment} /> : null}
          {data.approvedLeaveThisMonth ? <ApprovedLeaveTile approvedLeave={data.approvedLeaveThisMonth} /> : null}
        </div>
      ) : null}
    </div>
  )
}
