// Dashboard sections used by more than one dashboard, so each is written only once.
//   Super Admin and HR:            TodayAtAGlance, ThisMonthSection, PeopleSection, ActivitySection
//   Employee and Department Head:  MyMonthSection, MyLeaveBalanceSection,
//                                  MyPendingLeaveSection, AnnouncementsSection
import { CalendarCheckIcon, PlusIcon, UsersIcon } from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { Button } from '@/components/ui/button'
import { myAttendancePath, myLeavePath } from '@/config/navigation'
import { AnnouncementCards } from '@/features/announcements/AnnouncementCards'
import { useListAnnouncementsQuery } from '@/features/announcements/announcementsApi'
import { useSession } from '@/features/auth/useSession'
import { LeaveBalanceBars } from '@/features/leave/LeaveBalanceBars'
import { RecentLeaveList } from '@/features/leave/RecentLeaveList'
import { formatDate, formatMonth } from '@/lib/format'
import { SectionCard, ViewAllLink } from './cards'
import { SegmentBar, TodayRing } from './charts'
import { ActivityList } from './lists'

// All current employees: the sum of the per-department counts.
function countEmployees(data) {
  let total = 0
  for (const department of data.employeesByDepartment) {
    total = total + department.count
  }
  return total
}

// Company attendance today (Super Admin and HR): a ring with the four groups next to it.
// The groups and numbers are the backend's (the same as the Daily status tab); every
// person is in at most one group. People with no shift today, or on one of their
// holidays, are not counted. Each number appears once on the dashboard: the middle
// of the ring is the total clocked in (still working + finished, worked out by the backend).
export function TodayAtAGlance({ data }) {
  const { can } = useSession()
  const today = data.todayAttendance
  if (!today) {
    return null
  }

  const parts = [
    { label: 'Still working', hint: 'Not clocked out yet', value: today.stillWorking, fill: 'var(--chart-1)', dot: 'bg-chart-1' },
    { label: 'Finished', hint: 'Clocked in and out', value: today.finished, fill: 'var(--chart-2)', dot: 'bg-chart-2' },
    { label: 'On leave', hint: 'Approved leave, no clock-in', value: today.onLeave, fill: 'var(--chart-3)', dot: 'bg-chart-3' },
    { label: 'Not clocked in yet', hint: 'Expected to work today', value: today.notClockedInYet, fill: 'var(--chart-4)', dot: 'bg-chart-4' },
  ]

  // isHoliday = today is a holiday for EVERYONE.
  let description = formatDate(today.date)
  if (today.isHoliday) {
    description = description + ' · Holiday'
  }

  // All four groups are 0: nobody is planned to work today and nobody clocked in.
  let nobodyToday = true
  for (const part of parts) {
    if (part.value > 0) {
      nobodyToday = false
    }
  }

  return (
    <SectionCard
      title="Today at a glance"
      description={description}
      action={can('attendance:view') ? <ViewAllLink to="/attendance?view=daily">See who</ViewAllLink> : null}
    >
      {/* A very light petrol panel behind the ring and the numbers. */}
      <div className="flex flex-col items-center gap-6 rounded-lg bg-accent-soft/50 p-4 sm:flex-row sm:p-5">
        <TodayRing parts={parts} centerValue={today.clockedIn} centerLabel="clocked in" />
        <dl className="grid w-full flex-1 grid-cols-2 gap-x-6 gap-y-4">
          {parts.map((part) => (
            <div key={part.label} className="min-w-0">
              <dt className="flex items-center gap-2 text-small text-muted-foreground">
                <span className={part.dot + ' size-2.5 shrink-0 rounded-sm'} aria-hidden="true" />
                {part.label}
              </dt>
              <dd className="mt-0.5 text-xl font-semibold tabular-nums">{part.value}</dd>
              <dd className="text-xs text-muted-foreground">{part.hint}</dd>
            </div>
          ))}
        </dl>
      </div>
      {nobodyToday ? (
        <p className="mt-5 text-small text-muted-foreground">Nobody is planned to work today, for example on a weekend or a holiday.</p>
      ) : null}
      {/* The ring is hidden from screen readers, so its middle number is said here. */}
      <p className="sr-only">{today.clockedIn} clocked in today.</p>
    </SectionCard>
  )
}

// The soft icon backgrounds in "This month" (theme colours, light and dark mode).
const ICON_TONES = {
  petrol: 'bg-accent-soft text-accent-soft-foreground',
  green: 'bg-success-soft text-success',
}

// One figure in "This month": an icon, a label with a hint, and the number.
// tone: "petrol" or "green" (see ICON_TONES).
function FigureRow({ icon: Icon, label, hint, value, tone }) {
  return (
    <li className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
      <span className={ICON_TONES[tone] + ' flex size-9 shrink-0 items-center justify-center rounded-md'} aria-hidden="true">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <p className="text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
    </li>
  )
}

// Two company figures (Super Admin and HR): how many people work here now, and how
// many leave requests were approved this month. Each appears only when the backend
// sent it (it checks permissions). These numbers are shown nowhere else on the page.
export function ThisMonthSection({ data }) {
  const showEmployees = Boolean(data.employeesByDepartment)
  const showLeave = Boolean(data.approvedLeaveThisMonth)
  if (!showEmployees && !showLeave) {
    return null
  }

  let description
  if (showLeave) {
    description = formatMonth(data.approvedLeaveThisMonth.month)
  }

  return (
    <SectionCard title="This month" description={description}>
      <ul className="divide-y">
        {showEmployees ? <FigureRow icon={UsersIcon} label="Current employees" hint="Active or on leave, today" value={countEmployees(data)} tone="petrol" /> : null}
        {showLeave ? (
          <FigureRow icon={CalendarCheckIcon} label="Leave approved" hint="Requests approved this month" value={data.approvedLeaveThisMonth.count} tone="green" />
        ) : null}
      </ul>
    </SectionCard>
  )
}

// Employees who still work here, per department: a short list with a thin bar
// for each in the brand's petrol colour (the longest bar is the largest department).
// The total is in "This month".
export function PeopleSection({ data }) {
  if (!data.employeesByDepartment) {
    return null
  }

  let largest = 0
  for (const department of data.employeesByDepartment) {
    if (department.count > largest) {
      largest = department.count
    }
  }

  let content
  if (largest === 0) {
    content = <EmptyState title="No data yet" text="This list appears once there are active employee records." className="py-8" />
  } else {
    content = (
      <ul className="space-y-3">
        {data.employeesByDepartment.map((department) => (
          <li key={department.name}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate">{department.name}</span>
              <span className="font-semibold tabular-nums">{department.count}</span>
            </div>
            {/* The bar repeats the number above, so screen readers skip it. */}
            <div className="mt-1 h-1.5 rounded-full bg-muted" aria-hidden="true">
              <div className="h-full rounded-full bg-accent" style={{ width: (department.count / largest) * 100 + '%' }} />
            </div>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <SectionCard title="People by department" description="Current employees in each department">
      {content}
    </SectionCard>
  )
}

// Everyone's recent actions when the user may see them, otherwise their own.
export function ActivitySection({ data }) {
  const { can } = useSession()
  if (data.recentActivity) {
    return (
      <SectionCard title="Recent activity" action={can('activity:view') ? <ViewAllLink to="/activity" /> : null}>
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

// Own attendance from the 1st of this month to today, as one divided bar.
// Holidays, days off and approved leave are never counted as Absent (the backend decides).
export function MyMonthSection({ data }) {
  const { user } = useSession()
  const month = data.myAttendanceThisMonth
  if (!month) {
    return null
  }
  const parts = [
    { label: 'Present', value: month.present, hint: 'On time', color: 'bg-chart-2' },
    { label: 'Late', value: month.late, hint: 'After the grace period', color: 'bg-chart-4' },
    { label: 'Absent', value: month.absent, hint: 'Working day, no clock-in', color: 'bg-danger' },
    { label: 'Incomplete', value: month.incomplete, hint: 'No clock-out', color: 'bg-chart-3' },
  ]
  return (
    <SectionCard title="My attendance this month" description="From the 1st of the month to today" action={<ViewAllLink to={myAttendancePath(user)} />}>
      <SegmentBar parts={parts} />
    </SectionCard>
  )
}

function RequestLeaveButton() {
  const { user } = useSession()
  return (
    <Button asChild size="sm" variant="outline">
      <Link to={myLeavePath(user) + '?new=1'}>
        <PlusIcon aria-hidden="true" />
        Request leave
      </Link>
    </Button>
  )
}

// The leave that is left this year, with the "Request leave" button.
export function MyLeaveBalanceSection({ data }) {
  const { can } = useSession()
  if (!can('leave:view')) {
    return null
  }
  const canRequestLeave = can('leave:request') && data.me.employee !== null
  return (
    <SectionCard title="My leave balance" description="Working days this year" action={canRequestLeave ? <RequestLeaveButton /> : null}>
      <LeaveBalanceBars />
    </SectionCard>
  )
}

// My own leave requests that wait for a decision.
export function MyPendingLeaveSection({ data }) {
  const { can, user } = useSession()
  if (!can('leave:view')) {
    return null
  }

  // A Department Head's leave list also contains the team's requests, so their
  // own employee record is chosen.
  const params = { status: 'pending' }
  if (data.team !== undefined && data.me.employee) {
    params.employeeId = data.me.employee.id
  }

  return (
    <SectionCard title="My pending leave requests" action={<ViewAllLink to={myLeavePath(user)} />}>
      <RecentLeaveList params={params} emptyTitle="No pending requests" emptyText="Requests waiting for a decision appear here." />
    </SectionCard>
  )
}

// The 3 newest live announcements.
export function AnnouncementsSection() {
  const announcements = useListAnnouncementsQuery({ limit: 3 })

  let content
  if (announcements.isLoading) {
    content = <LoadingRows rows={2} className="p-0" />
  } else if (announcements.isError) {
    content = <ErrorState error={announcements.error} onRetry={announcements.refetch} className="py-6" />
  } else {
    content = <AnnouncementCards announcements={announcements.data.items} emptyText="No announcements right now." />
  }

  return (
    <SectionCard title="Latest announcements" action={<ViewAllLink to="/announcements" />}>
      {content}
    </SectionCard>
  )
}
