// The /dashboard page.
//
// It does two things:
//   1. Loads the dashboard data with GET /api/dashboard.
//   2. Shows the dashboard that matches the "layout" value in the answer.
//
// The backend decides the layout from the logged-in user's role:
//   "admin"        → Super Admin → AdminDashboard
//   "organisation" → HR          → HrDashboard
//   "personal"     → Employee    → EmployeeDashboard
//   "personal" with data.team → Department Head → DepartmentHeadDashboard
//
// Above every dashboard: the welcome band (WelcomeBanner) with the greeting, the
// date and role, one sentence about what the page is for, and the quick actions.
import { ErrorState, LoadingBlock } from '@/components/QueryState'
import { useSession } from '@/features/auth/useSession'
import { todayInBangladesh } from '@/lib/calendarDates'
import { formatDate } from '@/lib/format'
import { AdminDashboard } from './AdminDashboard'
import { useGetDashboardQuery } from './dashboardApi'
import { DepartmentHeadDashboard } from './DepartmentHeadDashboard'
import { EmployeeDashboard } from './EmployeeDashboard'
import { EmploymentLine } from './EmploymentLine'
import { HrDashboard } from './HrDashboard'
import { QuickActions } from './QuickActions'
import { WelcomeBanner } from './WelcomeBanner'

// PeopleDesk works in Bangladesh time, like the rest of the app.
const OFFICE_TIME_ZONE = 'Asia/Dhaka'

// "Good morning", "Good afternoon" or "Good evening", from the hour in Bangladesh.
function getGreeting() {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: OFFICE_TIME_ZONE }).format(new Date()))
  if (hour < 12) {
    return 'Good morning'
  }
  if (hour < 17) {
    return 'Good afternoon'
  }
  return 'Good evening'
}

// Today's date in Bangladesh, in the same style as the dates on the cards, e.g. "Dec 14, 2026".
function getTodayText() {
  return formatDate(todayInBangladesh())
}

// What this dashboard is for, shown under the greeting.
function getPurpose(data) {
  if (!data) {
    return 'Your overview'
  }
  if (data.layout === 'admin') {
    return 'What needs your decision, and the company today.'
  }
  if (data.layout === 'organisation') {
    return 'What needs HR, and the company today.'
  }
  if (data.team !== undefined) {
    return 'Your team today, and your own day.'
  }
  return 'Your day, your attendance and your leave.'
}

// Picks the dashboard for the layout the backend sent.
function SelectedDashboard({ data }) {
  if (data.layout === 'admin') {
    return <AdminDashboard data={data} />
  }
  if (data.layout === 'organisation') {
    return <HrDashboard data={data} />
  }
  // The backend sends "team" only to Department Heads.
  if (data.layout === 'personal' && data.team !== undefined) {
    return <DepartmentHeadDashboard data={data} />
  }
  if (data.layout === 'personal') {
    return <EmployeeDashboard data={data} />
  }
  return null
}

export default function DashboardPage() {
  const { user } = useSession()

  // refetchOnFocus: load fresh numbers when the user comes back to this browser tab.
  const dashboard = useGetDashboardQuery(undefined, { refetchOnFocus: true })

  // Employees and Department Heads ("personal" layout) see their job details
  // under the greeting.
  let jobLine = null
  if (dashboard.data && dashboard.data.layout === 'personal') {
    jobLine = <EmploymentLine employee={dashboard.data.me.employee} />
  }

  // "Dec 16, 2026 · HR": today's date and the user's role.
  let meta = getTodayText()
  if (user.role) {
    meta = meta + ' · ' + user.role.name
  }

  // The quick actions need the dashboard answer (it tells the role and the team).
  let actions = null
  if (dashboard.data) {
    actions = <QuickActions data={dashboard.data} />
  }

  // A readable width, centred (the same as the Tasks page): on a large monitor
  // the sections do not stretch.
  return (
    <div className="mx-auto w-full max-w-[1280px]">
      <WelcomeBanner
        title={getGreeting() + ', ' + user.firstName}
        documentTitle="Dashboard"
        meta={meta}
        summary={getPurpose(dashboard.data)}
        details={jobLine}
        actions={actions}
      />
      {dashboard.isLoading ? <LoadingBlock /> : null}
      {dashboard.isError ? <ErrorState error={dashboard.error} onRetry={dashboard.refetch} /> : null}
      {/* The sections fade in once when the data arrives (animation from src/index.css). */}
      {dashboard.data ? (
        <div className="animate-fade-in">
          <SelectedDashboard data={dashboard.data} />
        </div>
      ) : null}
    </div>
  )
}
