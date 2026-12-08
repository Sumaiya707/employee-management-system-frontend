// HR dashboard (the backend sends layout "organisation").
// Shows the HR person's own attendance today (if they have an employee record),
// the organisation's attendance today, the department chart with two number
// tiles, pending leave requests and activity.
import { Link } from 'react-router'
import { TodayAttendanceCard } from '@/features/attendance/TodayAttendanceCard'
import { useSession } from '@/features/auth/useSession'
import { RecentLeaveList } from '@/features/leave/RecentLeaveList'
import { shiftTimeText } from '@/lib/format'
import { PeopleOverview, TodayAttendanceSection } from './SharedSections'
import { SectionCard, ViewAllLink } from './cards'
import { ActivityList } from './lists'

// HR staff are employees too. When the HR account has its own employee record
// (data.me.employee), the dashboard starts with their own attendance today:
// clock in / clock out and today's shift from the roster (data.me.todayShift).
function MyAttendanceTodaySection({ data, canClock, canOpenRoster }) {
  let shiftText = 'No shift today'
  if (data.me && data.me.todayShift) {
    shiftText = data.me.todayShift.name + ' · ' + shiftTimeText(data.me.todayShift)
  }

  // "Roster" link only for users who may open the Shifts page.
  const shift = (
    <span className="flex flex-wrap items-center gap-x-2">
      {shiftText}
      {canOpenRoster ? (
        <Link to="/shifts" className="text-xs font-normal text-accent hover:underline">
          Roster
        </Link>
      ) : null}
    </span>
  )

  if (canClock) {
    return <TodayAttendanceCard title="My attendance today" shift={shift} />
  }

  // Without attendance:clock: only today's shift.
  return (
    <SectionCard title="My attendance today">
      <dl className="text-sm">
        <dt className="text-xs text-muted-foreground">Today's shift</dt>
        <dd className="mt-0.5 font-medium">{shift}</dd>
      </dl>
    </SectionCard>
  )
}

// Everyone's recent activity if the backend sent it (needs activity:view),
// otherwise the HR user's own recent activity.
function ActivitySection({ data, canOpenActivityLog }) {
  if (data.recentActivity) {
    return (
      <SectionCard title="Recent activity" action={canOpenActivityLog ? <ViewAllLink to="/activity" /> : null}>
        <ActivityList items={data.recentActivity} />
      </SectionCard>
    )
  }

  return (
    <SectionCard title="My recent activity" description="Your latest actions">
      <ActivityList items={data.myRecentActivity} showActor={false} />
    </SectionCard>
  )
}

// The newest pending leave requests of everyone (HR's own included).
// "View all" opens the Leave page on the Pending tab.
function PendingLeaveSection() {
  return (
    <SectionCard title="Pending leave requests" description="Waiting for a decision" action={<ViewAllLink to="/leave?status=pending" />}>
      <RecentLeaveList params={{ status: 'pending' }} showEmployee emptyTitle="No pending requests" emptyText="New leave requests waiting for a decision appear here." />
    </SectionCard>
  )
}

// data = the "data" part of the GET /api/dashboard answer.
export function HrDashboard({ data }) {
  const { can } = useSession()

  // The HR person's own employee record (null when the account has none).
  let ownRecord = null
  if (data.me && data.me.employee) {
    ownRecord = data.me.employee
  }

  return (
    <div className="flex flex-col gap-6">
      {ownRecord ? <MyAttendanceTodaySection data={data} canClock={can('attendance:clock')} canOpenRoster={can('roster:view')} /> : null}
      {data.todayAttendance ? <TodayAttendanceSection attendance={data.todayAttendance} title="Organisation attendance today" /> : null}

      <PeopleOverview data={data} />

      {/* Wide screens: pending leave and activity side by side. */}
      <div className={can('leave:view') ? 'grid gap-4 xl:grid-cols-2' : 'grid gap-4'}>
        {can('leave:view') ? <PendingLeaveSection /> : null}
        <ActivitySection data={data} canOpenActivityLog={can('activity:view')} />
      </div>
    </div>
  )
}
