// Main purpose: Shows the Super Admin dashboard with organisation KPIs and oversight sections.
// Super Admin dashboard (the backend sends layout "admin"): decide and oversee.
// The welcome band with quick actions is above it (DashboardPage).
//   KPI row       Waiting for your decision · Clocked in today · Current employees
//   Row 2         people by department 8 cols + company attendance today 4 cols
// Phones: one column in the same order, with the KPI cards first.
import { OrganisationKpiRow } from './RoleKpiRows'
import { PeopleSection, TodayAtAGlance } from './SharedSections'
import { TodoSection } from './TodoSection'

// data = the "data" part of the GET /api/dashboard answer.
export function AdminDashboard({ data }) {
  // Check which sections have data so missing parts are hidden.
  const hasToday = Boolean(data.todayAttendance)
  const hasPeople = Boolean(data.employeesByDepartment)

  return (
    <div className="flex flex-col gap-5">
      <OrganisationKpiRow data={data} lead={<TodoSection title="Waiting for your decision" />} />
      {/* Show the sections side by side only when data exists. */}
      {hasPeople || hasToday ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {hasPeople ? (
            <div className={hasToday ? 'flex min-w-0 flex-col xl:col-span-8' : 'flex min-w-0 flex-col xl:col-span-12'}>
              <PeopleSection data={data} />
            </div>
          ) : null}
          {hasToday ? (
            <div className={hasPeople ? 'flex min-w-0 flex-col xl:col-span-4' : 'flex min-w-0 flex-col xl:col-span-12'}>
              <TodayAtAGlance data={data} />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
