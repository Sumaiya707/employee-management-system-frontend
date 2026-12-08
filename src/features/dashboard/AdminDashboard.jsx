// Super Admin dashboard (the backend sends layout "admin").
// Shows today's attendance, the department chart with two number tiles
// (current employees, approved leave this month), pending leave requests
// and the recent activity.
import { useSession } from '@/features/auth/useSession'
import { RecentLeaveList } from '@/features/leave/RecentLeaveList'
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

      {/* Wide screens: pending leave and activity side by side. */}
      <div className={can('leave:view') ? 'grid gap-4 xl:grid-cols-2' : 'grid gap-4'}>
        {/* The newest pending leave requests; "View all" opens the Pending tab. */}
        {can('leave:view') ? (
          <SectionCard title="Pending leave requests" description="Waiting for a decision" action={<ViewAllLink to="/leave?status=pending" />}>
            <RecentLeaveList params={{ status: 'pending' }} showEmployee emptyTitle="No pending requests" emptyText="New leave requests waiting for a decision appear here." />
          </SectionCard>
        ) : null}

        {data.recentActivity ? (
          <SectionCard title="Recent activity" description="Latest actions across the system" action={activityLink}>
            <ActivityList items={data.recentActivity} />
          </SectionCard>
        ) : null}
      </div>
    </div>
  )
}
