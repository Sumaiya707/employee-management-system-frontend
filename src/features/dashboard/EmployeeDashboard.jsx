// Main purpose: Shows the personal dashboard for employees and department heads.
// Personal dashboard (the backend sends layout "personal" for Employees and
// Department Heads): My Workday for both, plus My Tasks for Employees only.
// (The compact greeting header is in DashboardPage.)
import { MyWorkdaySection, MyTasksSection } from './EmployeeSections'
import { useSession } from '@/features/auth/useSession'

// data = the "data" part of the GET /api/dashboard answer.
export function EmployeeDashboard({ data }) {
  const { user } = useSession()
  const isEmployee = Boolean(user && user.role && user.role.key === 'employee')

  return (
    <div className="flex flex-col gap-5">
      <div className="flex min-w-0 flex-col">
        <MyWorkdaySection data={data} />
      </div>
      {isEmployee ? (
        <div className="flex min-w-0 flex-col">
          <MyTasksSection />
        </div>
      ) : null}
    </div>
  )
}
