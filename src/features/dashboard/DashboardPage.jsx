// /dashboard page.
// Dashboard data load করে, user-এর layout অনুযায়ী section render করে।
// Section order এবং role-specific section dashboardConfig.js থেকে আসে।

import { ErrorState, LoadingBlock } from '@/components/QueryState'
import { useSession } from '@/features/auth/useSession'
import { todayInBangladesh } from '@/lib/calendarDates'
import { formatDate } from '@/lib/format'
import { useGetDashboardQuery } from './api/dashboardApi'
import { DASHBOARD_COMPONENTS, DASHBOARD_SECTIONS } from './dashboardConfig'
import { QuickActions } from './components/QuickActions'
import { WelcomeBanner } from './components/WelcomeBanner'

// সব সময় Bangladesh (Asia/Dhaka) সময়ে গণনা করা হয়।
const OFFICE_TIME_ZONE = 'Asia/Dhaka'

// ঘণ্টা দেখে সকাল/দুপুর/সন্ধ্যার Greeting selected হয়।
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

// বাংলাদেশের তারিখ সংক্ষিপ্ত ফরম্যাটে দেখানো হয়।
function getTodayText() {
  return formatDate(todayInBangladesh())
}

export default function DashboardPage() {
  const { user } = useSession()

  const dashboard = useGetDashboardQuery(undefined, { refetchOnFocus: true })

// Header's তারিখ, পরে designation অথবা role যোগ হয়।
  let meta = getTodayText()
  const isPersonal = dashboard.data?.layout === 'personal'
  const designation = isPersonal ? dashboard.data?.me?.employee?.designation?.name : null
  if (designation) {
    meta = meta + ' · ' + designation
  } else if (user.role) {
    meta = meta + ' · ' + user.role.name
  }

// Quick actions শুধু ড্যাশবোর্ড ডেটা এসেই Render হয়।
  let actions = null
  if (dashboard.data) {
    actions = <QuickActions data={dashboard.data} />
  }

  // Layout অনুযায়ী configured section list নেওয়া হচ্ছে।
  const sectionKeys = dashboard.data ? (DASHBOARD_SECTIONS[dashboard.data.layout] ?? []) : []

// লোডিং/এরর আগে, তারপর configured section গুলো রেন্ডার হয়।
  return (
    <div className="mx-auto w-full max-w-[1280px]">
      <WelcomeBanner
        title={getGreeting() + ', ' + user.firstName}
        documentTitle="Dashboard"
        meta={meta}
        actions={actions}
      />
      {dashboard.isLoading ? <LoadingBlock /> : null}
      {dashboard.isError ? <ErrorState error={dashboard.error} onRetry={dashboard.refetch} /> : null}
      {dashboard.data ? (
        <div className="animate-fade-in flex flex-col gap-5">
          {sectionKeys.map((key) => {
            const Section = DASHBOARD_COMPONENTS[key]
            return Section ? <Section key={key} data={dashboard.data} /> : null
          })}
        </div>
      ) : null}
    </div>
  )
}
