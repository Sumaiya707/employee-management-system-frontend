// Super Admin dashboard (the backend sends layout "admin"): decide and oversee.
// The welcome band with quick actions is above it (DashboardPage).
//   KPI row       Pending leave · Clocked in today · Current employees · Needs attention
//   Row 2         what waits for a decision (with the AI Monitor counts) 8 cols
//                 + company attendance today 4 cols
//   Row 3         people by department 8 cols + this month's figures 4 cols
//   Row 4         recent activity (full width)
// Phones: one column in the same order, with the KPI cards first.
import { OrganisationKpiRow } from './RoleKpiRows'
import { ActivitySection, PeopleSection, ThisMonthSection, TodayAtAGlance } from './SharedSections'
import { TodoSection } from './TodoSection'

// data = the "data" part of the GET /api/dashboard answer.
export function AdminDashboard({ data }) {
  const hasToday = Boolean(data.todayAttendance)
  const hasPeople = Boolean(data.employeesByDepartment)
  const hasMonth = Boolean(data.employeesByDepartment) || Boolean(data.approvedLeaveThisMonth)

  return (
    <div className="flex flex-col gap-5">
      <OrganisationKpiRow data={data} />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className={hasToday ? 'flex min-w-0 flex-col xl:col-span-8' : 'flex min-w-0 flex-col xl:col-span-12'}>
          <TodoSection title="Waiting for your decision" />
        </div>
        {hasToday ? (
          <div className="flex min-w-0 flex-col xl:col-span-4">
            <TodayAtAGlance data={data} />
          </div>
        ) : null}

        {hasPeople ? (
          <div className={hasMonth ? 'flex min-w-0 flex-col xl:col-span-8' : 'flex min-w-0 flex-col xl:col-span-12'}>
            <PeopleSection data={data} />
          </div>
        ) : null}
        {hasMonth ? (
          <div className={hasPeople ? 'flex min-w-0 flex-col xl:col-span-4' : 'flex min-w-0 flex-col xl:col-span-12'}>
            <ThisMonthSection data={data} />
          </div>
        ) : null}

        <div className="flex min-w-0 flex-col xl:col-span-12">
          <ActivitySection data={data} />
        </div>
      </div>
    </div>
  )
}
