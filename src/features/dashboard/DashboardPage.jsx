// Main purpose: Loads dashboard data and shows the layout for the signed-in user's role.
// The /dashboard page.
//
// It does two things:
//   1. Loads the dashboard data with GET /api/dashboard.
//   2. Shows the dashboard that matches the "layout" value in the answer.
//
// The backend decides the layout from the logged-in user's role:
//   "admin"        → Super Admin → AdminDashboard
//   "organisation" → HR          → HrDashboard
//   "personal"     → Employee / Department Head → EmployeeDashboard
//
// Above every dashboard: the compact welcome header (WelcomeBanner) with the
// greeting, the date and role/designation, and the quick actions.
import { ErrorState, LoadingBlock } from '@/components/QueryState'
import { useSession } from '@/features/auth/useSession'
import { todayInBangladesh } from '@/lib/calendarDates'
import { formatDate } from '@/lib/format'
import { AdminDashboard } from './AdminDashboard'
import { useGetDashboardQuery } from './dashboardApi'
import { EmployeeDashboard } from './EmployeeDashboard'
import { HrDashboard } from './HrDashboard'
import { QuickActions } from './QuickActions'
import { WelcomeBanner } from './WelcomeBanner'

// PeopleDesk works in Bangladesh time, like the rest of the app.
const OFFICE_TIME_ZONE = 'Asia/Dhaka'

// "Good morning", "Good afternoon" or "Good evening", from the hour in Bangladesh.**************************************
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

// Today's date in Bangladesh, in the same style as the dates on the cards, e.g. "Dec 14, 2026".****************
function getTodayText() {
  return formatDate(todayInBangladesh())
}

// Picks the dashboard for the layout the backend sent.****************************************
function SelectedDashboard({ data }) {
  if (data.layout === 'admin') {
    return <AdminDashboard data={data} />
  }
  if (data.layout === 'organisation') {
    return <HrDashboard data={data} />
  }
  if (data.layout === 'personal') {
    return <EmployeeDashboard data={data} />
  }
  return null
}

export default function DashboardPage() {
  // Read the signed-in user for the greeting and role label.
  const { user } = useSession()                    //useSession() gets the logged-in user's information.

  // refetchOnFocus: load fresh numbers when the user comes back to this browser tab.**************************
  //useGetDashboardQuery() requests the dashboard information.********

  const dashboard = useGetDashboardQuery(undefined, { refetchOnFocus: true })  

  // Header line: today's date and the role, or the employee's designation.
  // e.g. "Dec 16, 2026 · HR" / "Dec 16, 2026 · Software Engineer".

  let meta = getTodayText()                                     //It starts with today's date.
  const isPersonal = dashboard.data?.layout === 'personal'     //Then it checks whether the layout is personal.
  const designation = isPersonal ? dashboard.data?.me?.employee?.designation?.name : null //If it is a personal dashboard, it tries to get the employee's designation.
                                                                                            //Otherwise, it displays the user's role.
  if (designation) {
    meta = meta + ' · ' + designation
  } else if (user.role) {
    meta = meta + ' · ' + user.role.name
  }

  // The quick actions need the dashboard answer and the user's role.
  let actions = null
  if (dashboard.data) {
    actions = <QuickActions data={dashboard.data} />
  }

  // A readable width, centred (the same as the Tasks page): on a large monitor
  // the sections do not stretch.
  return (
    <div className="mx-auto w-full max-w-[1280px]">
      {/* Compact header shows the greeting, date, role and quick actions. */}
      <WelcomeBanner
        title={getGreeting() + ', ' + user.firstName}
        documentTitle="Dashboard"
        meta={meta}
        actions={actions}
      />
      {/* Show loading or error feedback while the dashboard loads. */}
      {/*Displays loading information or an error if the request fails.. */}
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
