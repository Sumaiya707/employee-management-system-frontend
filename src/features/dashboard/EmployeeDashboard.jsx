// Main purpose: Shows the personal dashboard for employees and department heads.
// Personal dashboard (the backend sends layout "personal" for Employees and
// Department Heads): my day, my month, my leave, my tasks and what is coming up.
// (The compact greeting header is in DashboardPage.)
//   12 columns from xl:
//     KPI row        Today · This month · Pending leave · Open tasks
//     Row 2          My workday (8) + My leave (4)
//     Row 3          My attendance (8) + Upcoming schedule (4)
//     Row 4          My tasks (full width)
//   Below xl everything stacks in one column.
import {
  EmployeeKpiRow,
  MyAttendanceSection,
  MyLeaveSection,
  MyTasksSection,
  MyWorkdaySection,
  UpcomingScheduleSection,
} from './EmployeeSections'

// data = the "data" part of the GET /api/dashboard answer.
export function EmployeeDashboard({ data }) {
  // Arrange the personal sections in a responsive grid.
  return (
    <div className="flex flex-col gap-5">
      <EmployeeKpiRow data={data} />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="flex min-w-0 flex-col xl:col-span-8">
          <MyWorkdaySection data={data} />
        </div>
        <div className="flex min-w-0 flex-col xl:col-span-4">
          <MyLeaveSection />
        </div>
        <div className="flex min-w-0 flex-col xl:col-span-8">
          <MyAttendanceSection data={data} />
        </div>
        <div className="flex min-w-0 flex-col xl:col-span-4">
          <UpcomingScheduleSection />
        </div>
        <div className="flex min-w-0 flex-col xl:col-span-12">
          <MyTasksSection />
        </div>
      </div>
    </div>
  )
}
