// Super Admin dashboard (the backend sends layout "admin").
// Shows today's attendance, approved leave this month, employees by department
// and the recent activity across the system.
import { ApprovedLeaveSection, DepartmentSection, TodayAttendanceSection } from './SharedSections'
import { SectionCard } from './cards'
import { ActivityList } from './lists'

// data = the "data" part of the GET /api/dashboard answer.
// A section is shown only if the backend included it.
export function AdminDashboard({ data }) {
  return (
    <div className="flex flex-col gap-6">
      {data.todayAttendance ? <TodayAttendanceSection attendance={data.todayAttendance} /> : null}

      <div className="grid gap-4 xl:grid-cols-3">
        {data.approvedLeaveThisMonth ? <ApprovedLeaveSection approvedLeave={data.approvedLeaveThisMonth} /> : null}
        {data.employeesByDepartment ? (
          <div className="xl:col-span-2">
            <DepartmentSection departments={data.employeesByDepartment} />
          </div>
        ) : null}
      </div>

      {data.recentActivity ? (
        <SectionCard title="Recent activity" description="Latest actions across the system">
          <ActivityList items={data.recentActivity} />
        </SectionCard>
      ) : null}
    </div>
  )
}
