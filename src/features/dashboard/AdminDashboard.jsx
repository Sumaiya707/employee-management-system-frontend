// Super Admin dashboard (the backend sends layout "admin"): decide and oversee.
// The welcome band with quick actions is above it (DashboardPage).
//   Main column:  what waits for a decision (with the AI Monitor counts),
//                 then company attendance today
//   Side column:  this month's figures, people by department, recent activity
// Phones: one column, in that order.
import { DashboardColumns } from './cards'
import { ActivitySection, PeopleSection, ThisMonthSection, TodayAtAGlance } from './SharedSections'
import { TodoSection } from './TodoSection'

// data = the "data" part of the GET /api/dashboard answer.
export function AdminDashboard({ data }) {
  return (
    <DashboardColumns
      main={
        <>
          <TodoSection title="Waiting for your decision" />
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
