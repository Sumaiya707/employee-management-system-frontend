// Employee dashboard (the backend sends layout "personal").
// Shows the employee's own attendance today (with today's shift), own job
// details, own attendance this month, own leave balances (full width), own
// pending leave requests and the latest announcements.
import { AlarmClockIcon, CircleAlertIcon, CircleCheckIcon, CircleXIcon, PlusIcon } from 'lucide-react'
import { Link } from 'react-router'
import { ErrorState, LoadingRows } from '@/components/QueryState'
import { EmploymentStatusBadge } from '@/components/StatusBadges'
import { Button } from '@/components/ui/button'
import { AnnouncementCards } from '@/features/announcements/AnnouncementCards'
import { useListAnnouncementsQuery } from '@/features/announcements/announcementsApi'
import { TodayAttendanceCard } from '@/features/attendance/TodayAttendanceCard'
import { useSession } from '@/features/auth/useSession'
import { LeaveBalanceTable } from '@/features/leave/LeaveBalanceTable'
import { RecentLeaveList } from '@/features/leave/RecentLeaveList'
import { EMPLOYMENT_TYPE_LABELS, formatDate, labelFor, shiftTimeText } from '@/lib/format'
import { SectionCard, StatItem, StatStrip, ViewAllLink } from './cards'

// Clock in / clock out card with today's shift, or a short message if
// clocking is not possible.
function AttendanceSection({ canClock, shiftText }) {
  if (canClock) {
    return <TodayAttendanceCard title="My attendance today" shift={shiftText} />
  }

  return (
    <SectionCard title="My attendance today">
      <p className="text-sm text-muted-foreground">Clocking in needs an employee record linked to your account. Please contact HR.</p>
    </SectionCard>
  )
}

// One label with its value, e.g. "Designation" / "Production Executive".
function DetailItem({ label, children }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-medium">{children}</dd>
    </div>
  )
}

// Same as DetailItem, for values shown as a coloured badge.
function BadgeItem({ label, children }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1">{children}</dd>
    </div>
  )
}

// The employee's own job details, from the dashboard answer (data.me.employee).
// Today's shift is shown here only when the attendance card cannot show it.
function EmploymentSection({ record, shiftText, showShift, canOpenProfile }) {
  let profileLink = null
  if (canOpenProfile) {
    profileLink = <ViewAllLink to="/profile">Profile</ViewAllLink>
  }

  if (!record) {
    return (
      <SectionCard title="My employment" className="xl:col-span-2" action={profileLink}>
        <p className="text-sm text-muted-foreground">No employee record is linked to your account.</p>
      </SectionCard>
    )
  }

  return (
    <SectionCard title="My employment" className="xl:col-span-2" action={profileLink}>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-4 text-sm">
        <DetailItem label="Employee ID">#{record.employeeCode}</DetailItem>
        {/* The position: the designation name ("—" for an older record without one). */}
        <DetailItem label="Designation">{record.designation ? record.designation.name : '—'}</DetailItem>
        <DetailItem label="Employment type">{labelFor(EMPLOYMENT_TYPE_LABELS, record.employmentType)}</DetailItem>
        <DetailItem label="Joined">{formatDate(record.joiningDate)}</DetailItem>
        {showShift ? <DetailItem label="Today's shift">{shiftText}</DetailItem> : null}
        {/* currentStatus shows "On leave" automatically during approved leave. */}
        <BadgeItem label="Job status">
          <EmploymentStatusBadge status={record.currentStatus} />
        </BadgeItem>
      </dl>
    </SectionCard>
  )
}

// Own attendance from the 1st of this month to today (data.myAttendanceThisMonth).
// The backend uses the daily rules: my holidays (for everyone or for my religion),
// days off, approved leave and today
// are never counted as Absent; today's ongoing clock-in counts as Present or Late.
function MyMonthSection({ month }) {
  return (
    <StatStrip title="My attendance this month" description="From the 1st of the month to today" gridClassName="grid-cols-2 xl:grid-cols-4">
      <StatItem label="Present" value={month.present} icon={CircleCheckIcon} to="/attendance" hint="On time" />
      <StatItem label="Late" value={month.late} icon={AlarmClockIcon} hint="After start + grace period" />
      <StatItem label="Absent" value={month.absent} icon={CircleXIcon} hint="Planned working day, no clock-in" />
      <StatItem label="Incomplete" value={month.incomplete} icon={CircleAlertIcon} hint="Clocked in, never out" />
    </StatStrip>
  )
}

// "Request leave" in the header of the leave balance.
function RequestLeaveButton() {
  return (
    <Button asChild size="sm" variant="outline">
      <Link to="/leave?new=1">
        <PlusIcon aria-hidden="true" />
        Request leave
      </Link>
    </Button>
  )
}

// "Latest announcements": the 3 newest live announcements (GET /api/announcements?limit=3).
function AnnouncementsSection() {
  const announcements = useListAnnouncementsQuery({ limit: 3 })

  let content
  if (announcements.isLoading) {
    content = <LoadingRows rows={2} />
  } else if (announcements.isError) {
    content = <ErrorState error={announcements.error} onRetry={announcements.refetch} />
  } else {
    content = <AnnouncementCards announcements={announcements.data.items} emptyText="No announcements right now." />
  }

  return (
    <SectionCard title="Latest announcements" description="Company news and notices" action={<ViewAllLink to="/announcements" />}>
      {content}
    </SectionCard>
  )
}

// data = the "data" part of the GET /api/dashboard answer.
export function EmployeeDashboard({ data }) {
  const { can } = useSession()

  // The employee record linked to this account (null if there is none).
  let record = null
  if (data.me && data.me.employee) {
    record = data.me.employee
  }

  // Today's shift from the roster (no entry or a day off = "No shift today").
  let shiftText = 'No shift today'
  if (data.me && data.me.todayShift) {
    shiftText = data.me.todayShift.name + ' · ' + shiftTimeText(data.me.todayShift)
  }

  // Clocking in and requesting leave both need an employee record.
  const canClock = can('attendance:clock') && record !== null
  const canRequestLeave = can('leave:request') && record !== null

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 xl:grid-cols-5">
        <div className="xl:col-span-3">
          <AttendanceSection canClock={canClock} shiftText={shiftText} />
        </div>
        <EmploymentSection record={record} shiftText={shiftText} showShift={!canClock} canOpenProfile={can('profile:view')} />
      </div>

      {data.myAttendanceThisMonth ? <MyMonthSection month={data.myAttendanceThisMonth} /> : null}

      {/* Own leave balances, full width so every column fits. */}
      {can('leave:view') ? <LeaveBalanceTable action={canRequestLeave ? <RequestLeaveButton /> : null} /> : null}

      {/* Two columns only when both cards are shown. */}
      <div className={can('leave:view') ? 'grid gap-4 xl:grid-cols-2' : 'grid gap-4'}>
        {/* Own requests waiting for a decision (the backend only returns your own). */}
        {can('leave:view') ? (
          <SectionCard title="My pending leave requests" description="Waiting for a decision" action={<ViewAllLink to="/leave" />}>
            <RecentLeaveList params={{ status: 'pending' }} emptyTitle="No pending requests" emptyText="Requests waiting for a decision appear here." />
          </SectionCard>
        ) : null}
        <AnnouncementsSection />
      </div>
    </div>
  )
}
