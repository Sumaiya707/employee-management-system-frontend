// HR dashboard (the backend sends layout "organisation"): run the office, and my own day.
// The welcome band with quick actions is above it (DashboardPage).
//   Main column:  HR's to-do list (with the AI Monitor counts), company attendance today
//   Side column:  "My day" (own clock and lunch, when HR has an employee record),
//                 this month's figures, people by department, recent activity
// Phones: one column; "My day" comes first.
import { DashboardColumns } from './cards'
import { MyTodaySection } from './MyTodaySection'
import { ActivitySection, PeopleSection, ThisMonthSection, TodayAtAGlance } from './SharedSections'
import { TodoSection } from './TodoSection'

// data = the "data" part of the GET /api/dashboard answer.
export function HrDashboard({ data }) {
  return (
    <DashboardColumns
      sideTop={data.me.employee ? <MyTodaySection data={data} /> : null}
      main={
        <>
          <TodoSection title="To do" />
          <TodayAtAGlance data={data} />
        </>
      }
      side={
        <>
          <ThisMonthSection data={data} />
          <PeopleSection data={data} />
          <ActivitySection data={data} />
        </>
      }
    />
  )
}
