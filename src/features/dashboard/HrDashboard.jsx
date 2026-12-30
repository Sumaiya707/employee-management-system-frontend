// Main purpose: Shows the HR dashboard with office tasks and attendance summaries.
// HR dashboard (the backend sends layout "organisation"): run the office, and my own day.
// The welcome band with quick actions is above it (DashboardPage).
//   KPI row       Clocked in today · Current employees
//   Row 2         HR's to-do list 8 cols + company attendance 4 cols
//   Row 3         My workday full width (when HR has an employee record)
// Phones: one column in the same order, with the KPI cards first.
import { OrganisationKpiRow } from './RoleKpiRows'
import { MyTodaySection } from './MyTodaySection'
import { TodayAtAGlance } from './SharedSections'
import { TodoSection } from './TodoSection'

// data = the "data" part of the GET /api/dashboard answer. The backend response is passed as a prop named 'data'.
export function HrDashboard({ data }) {
  // Don't fetch anything. Only check the data already received.
  const hasToday = Boolean(data.todayAttendance)
  const hasWorkday = Boolean(data.me.employee)

  return (
    <div className="flex flex-col gap-5">
      <OrganisationKpiRow data={data} />
      {/* Responsive grid for tasks, attendance and workday. */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className={hasToday ? 'flex min-w-0 flex-col xl:col-span-8' : 'flex min-w-0 flex-col xl:col-span-12'}>
          <TodoSection title="To do" />
        </div>
        {hasToday ? (
          <div className="flex min-w-0 flex-col xl:col-span-4">
            <TodayAtAGlance data={data} />
          </div>
        ) : null}

        {hasWorkday ? (
          <div className="flex min-w-0 flex-col xl:col-span-12">
            <MyTodaySection data={data} />
          </div>
        ) : null}
      </div>
    </div>
  )
}
