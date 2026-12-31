// Main purpose: Shows the Super Admin dashboard with organisation KPIs and oversight sections.
// Super Admin dashboard (the backend sends layout "admin"): decide and oversee.
// The welcome band with quick actions is above it (DashboardPage).
//   KPI row       Clocked in today · Current employees
//   Row 2         Today at a glance (full width when attendance data is present)
// Phones: one column in the same order, with the KPI cards first.
import { OrganisationKpiRow } from './RoleKpiRows'
import { TodayAtAGlance } from './SharedSections'

// data = the "data" part of the GET /api/dashboard answer.
export function AdminDashboard({ data }) {
  // Check which sections have data so missing parts are hidden.
  const hasToday = Boolean(data.todayAttendance)

  return (
    <div className="flex flex-col gap-5">
      <OrganisationKpiRow data={data} />
      {hasToday ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="flex min-w-0 flex-col xl:col-span-12">
            <TodayAtAGlance data={data} />
          </div>
        </div>
      ) : null}
    </div>
  )
}
