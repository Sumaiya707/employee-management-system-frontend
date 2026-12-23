// Department Head dashboard: my team first, my own day beside it.
// (The job details line is in the page header, see DashboardPage.)
//   KPI row       My team · Clocked in today · On leave today · Pending leave
//   Row 2         My workday 8 cols + my leave (balance and pending requests) 4 cols
//   Row 3         My team today 8 cols + team leave waiting for my decision 4 cols
//   Row 4         my attendance this month 6 cols + announcements 6 cols
// data.team has only COUNTS for the team, or is null when they head no department.
import { useSession } from '@/features/auth/useSession'
import { RecentLeaveList } from '@/features/leave/RecentLeaveList'
import { AttendanceBar } from './AttendanceBar'
import { SectionCard, ViewAllLink } from './cards'
import { MyTodaySection } from './MyTodaySection'
import { TeamKpiRow } from './RoleKpiRows'
import { AnnouncementsSection, MyLeaveOverviewSection, MyMonthSection } from './SharedSections'

// The team's leave requests that wait for the head's decision.
function TeamLeaveSection({ team, ownEmployeeId }) {
  let description = 'No team requests wait for a decision'
  if (team.pendingLeaveCount === 1) {
    description = '1 request waits for a decision'
  } else if (team.pendingLeaveCount > 1) {
    description = team.pendingLeaveCount + ' requests wait for a decision'
  }
  return (
    <SectionCard
      title="Team leave"
      description={description}
      count={team.pendingLeaveCount}
      action={<ViewAllLink to="/leave?status=pending" />}
      tone="amber"
    >
      <RecentLeaveList
        params={{ status: 'pending', limit: 8 }}
        showEmployee
        excludeEmployeeId={ownEmployeeId}
        emptyTitle="Nothing to decide"
        emptyText="New leave requests from your team appear here."
      />
    </SectionCard>
  )
}

function teamSizeText(team) {
  return team.size + (team.size === 1 ? ' team member' : ' team members')
}

// data = the "data" part of the GET /api/dashboard answer.
export function DepartmentHeadDashboard({ data }) {
  const { can } = useSession()
  const team = data.team
  const canViewLeave = can('leave:view')
  const hasTeamLeave = team !== null && canViewLeave
  const hasMonth = Boolean(data.myAttendanceThisMonth)

  let ownEmployeeId
  if (data.me.employee) {
    ownEmployeeId = data.me.employee.id
  }

  return (
    <div className="flex flex-col gap-5">
      <TeamKpiRow data={data} />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className={canViewLeave ? 'flex min-w-0 flex-col xl:col-span-8' : 'flex min-w-0 flex-col xl:col-span-12'}>
          <MyTodaySection data={data} />
        </div>
        {canViewLeave ? (
          <div className="flex min-w-0 flex-col xl:col-span-4">
            <MyLeaveOverviewSection data={data} />
          </div>
        ) : null}

        <div className={hasTeamLeave ? 'flex min-w-0 flex-col xl:col-span-8' : 'flex min-w-0 flex-col xl:col-span-12'}>
          {team === null ? (
            <SectionCard title="My team today" description="Team overview" tone="stone">
              <p className="text-sm text-muted-foreground">You are not assigned as head of a department yet.</p>
            </SectionCard>
          ) : (
            <AttendanceBar attendance={team.today} title={'My team today · ' + team.department.name} note={teamSizeText(team)} />
          )}
        </div>
        {hasTeamLeave ? (
          <div className="flex min-w-0 flex-col xl:col-span-4">
            <TeamLeaveSection team={team} ownEmployeeId={ownEmployeeId} />
          </div>
        ) : null}

        {hasMonth ? (
          <div className="flex min-w-0 flex-col xl:col-span-6">
            <MyMonthSection data={data} />
          </div>
        ) : null}
        <div className={hasMonth ? 'flex min-w-0 flex-col xl:col-span-6' : 'flex min-w-0 flex-col xl:col-span-12'}>
          <AnnouncementsSection />
        </div>
      </div>
    </div>
  )
}
