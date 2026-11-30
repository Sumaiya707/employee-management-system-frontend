// HR dashboard (the backend sends layout "organisation").
// Shows the HR person's own workday (if they have an employee record), today's
// attendance, approved leave this month, employees by department, and activity.
import { TodayAttendanceCard } from '@/features/attendance/TodayAttendanceCard'
import { useSession } from '@/features/auth/useSession'
import { shiftTimeText } from '@/lib/format'
import { ApprovedLeaveSection, DepartmentSection, TodayAttendanceSection } from './SharedSections'
import { SectionCard, ViewAllLink } from './cards'
import { ActivityList } from './lists'

// HR staff are employees too. When the HR account has its own employee record
// (data.me.employee), the dashboard starts with their own workday:
// clock in / clock out and today's shift from the roster (data.me.todayShift).
function MyWorkdaySection({ data, canClock }) {
  let todayShift = null
  if (data.me && data.me.todayShift) {
    todayShift = data.me.todayShift
  }

  return (
    <div className="grid gap-4 xl:grid-cols-5">
      <div className="xl:col-span-3">{canClock ? <TodayAttendanceCard /> : null}</div>
      <SectionCard title="Today's shift" className="xl:col-span-2" action={<ViewAllLink to="/shifts">Roster</ViewAllLink>}>
        <p className="text-sm">{todayShift ? todayShift.name + ' · ' + shiftTimeText(todayShift) : 'No shift today'}</p>
      </SectionCard>
    </div>
  )
}

// Everyone's recent activity if the backend sent it (needs activity:view),
// otherwise the HR user's own recent activity.
function ActivitySection({ data }) {
  if (data.recentActivity) {
    return (
      <SectionCard title="Recent activity">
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
      {ownRecord ? <MyWorkdaySection data={data} canClock={can('attendance:clock')} /> : null}
      {data.todayAttendance ? <TodayAttendanceSection attendance={data.todayAttendance} /> : null}

      <div className="grid gap-4 xl:grid-cols-3">
        {data.approvedLeaveThisMonth ? <ApprovedLeaveSection approvedLeave={data.approvedLeaveThisMonth} /> : null}
        {data.employeesByDepartment ? (
          <div className="xl:col-span-2">
            <DepartmentSection departments={data.employeesByDepartment} />
          </div>
        ) : null}
      </div>

      <ActivitySection data={data} />
    </div>
  )
}
