// HR dashboard (the backend sends layout "organisation"): run the office, and my own day.
// The welcome band with quick actions is above it (DashboardPage).
//   KPI row       Pending leave · Clocked in today · Current employees · Needs attention
//   Row 2         HR's to-do list (with the AI Monitor counts) 8 cols + company attendance 4 cols
//   Row 3         My workday 8 cols (when HR has an employee record) + this month 4 cols
//                 (without an employee record: people by department 8 cols + this month 4 cols)
//   Row 4         people by department + recent activity (6 cols each)
// Phones: one column in the same order, with the KPI cards first.
import { OrganisationKpiRow } from './RoleKpiRows'
import { MyTodaySection } from './MyTodaySection'
import { ActivitySection, PeopleSection, ThisMonthSection, TodayAtAGlance } from './SharedSections'
import { TodoSection } from './TodoSection'

// data = the "data" part of the GET /api/dashboard answer.
export function HrDashboard({ data }) {
  const hasToday = Boolean(data.todayAttendance)
  const hasPeople = Boolean(data.employeesByDepartment)
  const hasMonth = Boolean(data.employeesByDepartment) || Boolean(data.approvedLeaveThisMonth)
  const hasWorkday = Boolean(data.me.employee)

  return (
    <div className="flex flex-col gap-5">
      <OrganisationKpiRow data={data} />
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
          <div className={hasMonth ? 'flex min-w-0 flex-col xl:col-span-8' : 'flex min-w-0 flex-col xl:col-span-12'}>
            <MyTodaySection data={data} />
          </div>
        ) : null}
        {hasWorkday ? (
          hasMonth ? (
            <div className="flex min-w-0 flex-col xl:col-span-4">
              <ThisMonthSection data={data} />
            </div>
          ) : null
        ) : hasPeople ? (
          <>
            <div className={hasMonth ? 'flex min-w-0 flex-col xl:col-span-8' : 'flex min-w-0 flex-col xl:col-span-12'}>
              <PeopleSection data={data} />
            </div>
            {hasMonth ? (
              <div className="flex min-w-0 flex-col xl:col-span-4">
                <ThisMonthSection data={data} />
              </div>
            ) : null}
          </>
        ) : hasMonth ? (
          <div className="flex min-w-0 flex-col xl:col-span-12">
            <ThisMonthSection data={data} />
          </div>
        ) : null}

        {hasWorkday && hasPeople ? (
          <>
            <div className="flex min-w-0 flex-col xl:col-span-6">
              <PeopleSection data={data} />
            </div>
            <div className="flex min-w-0 flex-col xl:col-span-6">
              <ActivitySection data={data} />
            </div>
          </>
        ) : null}
        {(hasWorkday && !hasPeople) || !hasWorkday ? (
          <div className="flex min-w-0 flex-col xl:col-span-12">
            <ActivitySection data={data} />
          </div>
        ) : null}
      </div>
    </div>
  )
}
