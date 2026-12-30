// Main purpose: Shows the HR dashboard with office tasks, attendance and people summaries.
// HR dashboard (the backend sends layout "organisation"): run the office, and my own day.
// The welcome band with quick actions is above it (DashboardPage).
//   KPI row       Clocked in today · Current employees
//   Row 2         HR's to-do list 8 cols + company attendance 4 cols
//   Row 3         My workday 8 cols (when HR has an employee record) + people by
//                 department 4 cols (without an employee record: people full width)
// Phones: one column in the same order, with the KPI cards first.
import { OrganisationKpiRow } from './RoleKpiRows'
import { MyTodaySection } from './MyTodaySection'
import { PeopleSection, TodayAtAGlance } from './SharedSections'
import { TodoSection } from './TodoSection'

// data = the "data" part of the GET /api/dashboard answer.
export function HrDashboard({ data }) {
  // Check which sections the backend sent before showing them.
  const hasToday = Boolean(data.todayAttendance)
  const hasPeople = Boolean(data.employeesByDepartment)
  const hasWorkday = Boolean(data.me.employee)

  return (
    <div className="flex flex-col gap-5">
      <OrganisationKpiRow data={data} />
      {/* Responsive grid for tasks, attendance, workday and people. */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className={hasToday ? 'flex min-w-0 flex-col xl:col-span-8' : 'flex min-w-0 flex-col xl:col-span-12'}>
          <TodoSection title="To do" />
        </div>
        {hasToday ? (
          <div className="flex min-w-0 flex-col xl:col-span-4">
            <TodayAtAGlance data={data} />
          </div>
        ) : null}

        {/* Show the HR workday and department list when available. */}
        {hasWorkday ? (
          <div className={hasPeople ? 'flex min-w-0 flex-col xl:col-span-8' : 'flex min-w-0 flex-col xl:col-span-12'}>
            <MyTodaySection data={data} />
          </div>
        ) : null}
        {hasPeople ? (
          <div className={hasWorkday ? 'flex min-w-0 flex-col xl:col-span-4' : 'flex min-w-0 flex-col xl:col-span-12'}>
            <PeopleSection data={data} />
          </div>
        ) : null}
      </div>
    </div>
  )
}
