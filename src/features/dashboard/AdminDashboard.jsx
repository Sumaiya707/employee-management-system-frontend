// Super Admin dashboard (the backend sends layout "admin").
// Shows today's attendance, the department chart with two number tiles
// (current employees, approved leave this month) and the recent activity.
import { useSession } from '@/features/auth/useSession'
import { PeopleOverview, TodayAttendanceSection } from './SharedSections'
import { SectionCard, ViewAllLink } from './cards'
import { ActivityList } from './lists'

// data = the "data" part of the GET /api/dashboard answer.
// A section is shown only if the backend included it.
export function AdminDashboard({ data }) {
  const { can } = useSession()

  // "View all" opens the Activity Log, only for users who may open it.
  let activityLink = null
  if (can('activity:view')) {
    activityLink = <ViewAllLink to="/activity" />
  }

  return (
    <div className="flex flex-col gap-6">
      {data.todayAttendance ? <TodayAttendanceSection attendance={data.todayAttendance} title="Attendance today" /> : null}

      <PeopleOverview data={data} />

      {data.recentActivity ? (
        <SectionCard title="Recent activity" description="Latest actions across the system" action={activityLink}>
          <ActivityList items={data.recentActivity} />
        </SectionCard>
      ) : null}
    </div>
  )
}
