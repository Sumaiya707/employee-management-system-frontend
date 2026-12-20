// Department Head dashboard: my team first, my own day beside it.
// (The job details line is in the page header, see DashboardPage.)
//   Main column:  my team today, team leave waiting for my decision, my attendance
//                 this month, the latest announcements
//   Side column:  "My day" (clock in / out and lunch) at the top, my leave balance,
//                 my own pending requests
// data.team has only COUNTS for the team, or is null when they head no department.
import { useSession } from '@/features/auth/useSession'
import { RecentLeaveList } from '@/features/leave/RecentLeaveList'
import { AttendanceBar } from './AttendanceBar'
import { DashboardColumns, SectionCard, ViewAllLink } from './cards'
import { MyTodaySection } from './MyTodaySection'
import { AnnouncementsSection, MyLeaveBalanceSection, MyMonthSection, MyPendingLeaveSection } from './SharedSections'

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

function TeamSections({ data }) {
  const { can } = useSession()
  const team = data.team
  if (team === null) {
    return (
      <SectionCard title="My team today">
        <p className="text-sm text-muted-foreground">You are not assigned as head of a department yet.</p>
      </SectionCard>
    )
  }

  let ownEmployeeId
  if (data.me.employee) {
    ownEmployeeId = data.me.employee.id
  }
  const teamSize = team.size + (team.size === 1 ? ' team member' : ' team members')
  return (
    <>
      <AttendanceBar attendance={team.today} title={'My team today · ' + team.department.name} note={teamSize} />
      {can('leave:view') ? <TeamLeaveSection team={team} ownEmployeeId={ownEmployeeId} /> : null}
    </>
  )
}

// data = the "data" part of the GET /api/dashboard answer.
export function DepartmentHeadDashboard({ data }) {
  return (
    <div className="flex flex-col gap-5">
      <DashboardColumns
        sideTop={<MyTodaySection data={data} />}
        main={
          <>
            <TeamSections data={data} />
            <MyMonthSection data={data} />
            <AnnouncementsSection />
          </>
        }
        side={
          <>
            <MyLeaveBalanceSection data={data} />
            <MyPendingLeaveSection data={data} />
          </>
        }
      />
    </div>
  )
}
