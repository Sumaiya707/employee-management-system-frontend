// Main purpose: Shows the personal dashboard for employees and department heads.
// Personal dashboard (the backend sends layout "personal" for Employees and
// Department Heads): My Workday for both.
// (The compact greeting header is in DashboardPage.)
import { MyWorkdaySection } from './EmployeeSections'

// data = the "data" part of the GET /api/dashboard answer.
export function EmployeeDashboard({ data }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex min-w-0 flex-col">
        <MyWorkdaySection data={data} />
      </div>
    </div>
  )
}
