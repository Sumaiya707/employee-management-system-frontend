// Employee Dashboard section variants (the backend's "personal" layout only).
// Every section here reuses the existing APIs, hooks and primitives; other role
// dashboards keep using SharedSections, MyTodaySection and AnnouncementCards.
import { CalendarCheckIcon, CalendarDaysIcon, ChevronRightIcon, Clock3Icon, ListTodoIcon } from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AnnouncementRows } from '@/features/announcements/AnnouncementCards'
import { useListAnnouncementsQuery } from '@/features/announcements/announcementsApi'
import { useGetTodayAttendanceQuery, useListAttendanceQuery } from '@/features/attendance/attendanceApi'
import { TodayAttendanceCard } from '@/features/attendance/TodayAttendanceCard'
import { useSession } from '@/features/auth/useSession'
import { LeaveBalanceBars } from '@/features/leave/LeaveBalanceBars'
import { useListLeavesQuery } from '@/features/leave/leaveApi'
import { RecentLeaveList } from '@/features/leave/RecentLeaveList'
import { LunchTimer } from '@/features/lunch/LunchTimer'
import { ScheduleItem } from '@/features/schedule/ScheduleItem'
import { useGetMyScheduleQuery } from '@/features/schedule/scheduleApi'
import { DueDateText, TaskStatusBadge } from '@/features/tasks/TaskBadges'
import { useGetTaskSummaryQuery, useListTasksQuery } from '@/features/tasks/tasksApi'
import { myAttendancePath, myLeavePath } from '@/config/navigation'
import { addDays, todayInBangladesh } from '@/lib/calendarDates'
import { WEEKDAY_SHORT, formatDate, formatMinutes, formatTime, shiftTimeText } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ViewAllLink } from './cards'
import { SegmentBar, WorkedHoursChart } from './charts'
import { KpiCard } from './KpiCard'

// ---- Top row: four equal KPI cards ----

export function EmployeeKpiRow({ data }) {
  const { can } = useSession()
  const canClock = can('attendance:clock') && Boolean(data.me.employee)
  const canLeave = can('leave:view')
  const canTasks = can('dashboard:view')

  // Same query arguments as the sections below, so RTK Query shares one answer.
  const todayQuery = useGetTodayAttendanceQuery(undefined, { skip: !canClock })
  const leaves = useListLeavesQuery({ status: 'pending', limit: 3 }, { skip: !canLeave })
  const taskSummary = useGetTaskSummaryQuery({ view: 'mine' }, { skip: !canTasks })

  let todayValue = '—'
  let todayHint
  if (data.me.isOnLeaveToday) {
    todayValue = 'On leave'
    todayHint = 'Approved leave today'
  } else if (todayQuery.isLoading) {
    todayHint = "Loading today's status…"
  } else if (todayQuery.isError) {
    if (data.me.todayShift) {
      todayValue = 'Scheduled'
      todayHint = data.me.todayShift.name + ' · ' + shiftTimeText(data.me.todayShift)
    } else {
      todayValue = 'No shift'
      todayHint = 'Attendance status unavailable'
    }
  } else if (todayQuery.data) {
    const today = todayQuery.data
    const record = today.attendance
    if (today.startsOn && !record) {
      todayValue = 'Not started'
      todayHint = 'Attendance starts ' + formatDate(today.startsOn)
    } else if (record) {
      if (record.isIncomplete) {
        todayValue = 'Incomplete'
        todayHint = 'Clock-out missing'
      } else if (record.isOpen) {
        todayValue = 'Clocked in'
        todayHint = 'Since ' + formatTime(record.clockIn)
      } else {
        todayValue = 'Clocked out'
        todayHint = 'Worked ' + formatMinutes(record.workedMinutes)
      }
    } else if (today.holiday) {
      todayValue = 'Holiday'
      todayHint = today.holiday.name
    } else if (data.me.todayShift) {
      todayValue = 'Not clocked in'
      todayHint = data.me.todayShift.name + ' · ' + shiftTimeText(data.me.todayShift)
    } else {
      todayValue = 'No shift'
      todayHint = 'Nothing scheduled today'
    }
  } else if (data.me.todayShift) {
    todayValue = 'Scheduled'
    todayHint = data.me.todayShift.name + ' · ' + shiftTimeText(data.me.todayShift)
  } else {
    todayValue = 'No shift'
    todayHint = 'Nothing scheduled today'
  }

  const month = data.myAttendanceThisMonth
  const monthValue = month ? String(month.present) : '—'
  const monthHint = month
    ? 'Present days · ' + month.late + ' late · ' + month.absent + ' absent · ' + month.incomplete + ' incomplete'
    : 'No attendance summary yet'

  let leaveValue = '—'
  let leaveHint = 'Requests waiting for a decision'
  if (!canLeave) {
    leaveHint = 'Leave is not available'
  } else if (leaves.isLoading) {
    leaveHint = 'Loading…'
  } else if (leaves.isError) {
    leaveHint = 'Could not load'
  } else if (leaves.data) {
    const statusCounts = leaves.data.meta.statusCounts
    let pending = leaves.data.meta.total
    if (statusCounts && statusCounts.pending !== undefined) {
      pending = statusCounts.pending
    }
    leaveValue = String(pending)
    if (pending === 0) {
      leaveHint = 'No pending requests'
    } else if (pending === 1) {
      leaveHint = 'Request waiting for a decision'
    } else {
      leaveHint = 'Requests waiting for a decision'
    }
  }

  let taskValue = '—'
  let taskHint = 'Assigned to you'
  if (!canTasks) {
    taskHint = 'Tasks are not available'
  } else if (taskSummary.isLoading) {
    taskHint = 'Loading…'
  } else if (taskSummary.isError) {
    taskHint = 'Could not load'
  } else if (taskSummary.data) {
    const summary = taskSummary.data
    const open = (summary.assigned || 0) + (summary.pending || 0) + (summary.ongoing || 0) + (summary.in_review || 0)
    taskValue = String(open)
    if (summary.overdue > 0) {
      taskHint = summary.overdue + ' overdue'
    } else if (summary.dueSoon > 0) {
      taskHint = summary.dueSoon + ' due soon'
    } else if (open === 0) {
      taskHint = 'No open tasks'
    } else {
      taskHint = 'Open tasks assigned to you'
    }
  }

  const hasOverdueTasks = Boolean(taskSummary.data && taskSummary.data.overdue > 0)
  const todayTone = todayValue === 'Incomplete' ? 'earth' : 'glacier'

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard title="Today" value={todayValue} hint={todayHint} icon={Clock3Icon} surface={todayTone} />
      <KpiCard title="This month" value={monthValue} hint={monthHint} icon={CalendarCheckIcon} surface="sage" />
      <KpiCard
        title="Pending leave"
        value={leaveValue}
        hint={leaveHint}
        icon={CalendarDaysIcon}
        surface="amber"
        warningIcon
      />
      <KpiCard title="Open tasks" value={taskValue} hint={taskHint} icon={ListTodoIcon} surface={hasOverdueTasks ? 'earth' : 'stone'} />
    </div>
  )
}

// ---- Row 2: My workday (8 cols) + My leave (4 cols) ----

// The employee's own clock in / out and lunch timer, in one card with the deep-teal
// status band. The same permission and employee-record rules as MyTodaySection.
export function MyWorkdaySection({ data }) {
  const { can } = useSession()

  let shiftText = 'No shift today'
  if (data.me.todayShift) {
    shiftText = data.me.todayShift.name + ' · ' + shiftTimeText(data.me.todayShift)
  }
  // "Roster" link only for users who may open the roster.
  const shift = (
    <span className="flex flex-wrap items-center gap-x-2">
      {shiftText}
      {can('roster:view') ? (
        <Link to="/shifts" className="text-accent underline-offset-4 hover:underline">
          Roster
        </Link>
      ) : null}
    </span>
  )

  // Clocking in needs an employee record.
  if (!can('attendance:clock') || !data.me.employee) {
    let message = <p className="text-sm text-muted-foreground">Clocking in needs an employee record linked to your account. Please contact HR.</p>
    if (data.me.employee) {
      message = <div className="text-sm">Today's shift: {shift}</div>
    }
    return (
      <Card className="flex min-w-0 flex-1 flex-col">
        <CardHeader>
          <div className="min-w-0">
            <CardTitle>My workday</CardTitle>
            <CardDescription>Today's attendance and lunch break</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col rounded-b-xl bg-[#DDD3C2] shadow-[inset_0_1px_0_#C0B29E] dark:bg-transparent dark:shadow-none">
          {message}
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="flex min-w-0 flex-1 flex-col overflow-hidden">
      <TodayAttendanceCard title="My workday" shift={shift} variant="workday" />
      <div className="mt-auto border-t border-[#C0B29E] bg-[#DDD3C2] px-5 py-3.5 sm:px-6 dark:border-border/80 dark:bg-muted/20">
        <LunchTimer embedded />
      </div>
    </Card>
  )
}

// Leave balances per type and up to 3 pending requests. The single "View leave"
// link in the header replaces the separate Request leave button (now in QuickActions).
export function MyLeaveSection() {
  const { can, user } = useSession()
  if (!can('leave:view')) {
    return null
  }

  return (
    <Card className="flex min-w-0 flex-1 flex-col">
      <CardHeader>
        <div className="min-w-0">
          <CardTitle>My leave</CardTitle>
          <CardDescription>Balances and requests waiting for a decision</CardDescription>
        </div>
        <div className="ml-auto">
          <ViewAllLink to={myLeavePath(user)}>View leave</ViewAllLink>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-5 rounded-b-xl bg-[#C4D0BC] shadow-[inset_0_1px_0_#A1B39A] dark:bg-transparent dark:shadow-none">
        <LeaveBalanceBars compact />
        <div className="border-t border-[#A6B8A0] pt-4 dark:border-border/80">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-[15px] font-semibold tracking-[-0.01em] text-foreground">Pending requests</h3>
            <p className="text-xs text-muted-foreground">Waiting for a decision</p>
          </div>
          <div className="mt-2">
            <RecentLeaveList
              params={{ status: 'pending', limit: 3 }}
              emptyTitle="No pending requests"
              emptyText="Requests waiting for a decision appear here."
            />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ---- Row 3: My attendance (8 cols) + Upcoming schedule (4 cols) ----

// The 7 calendar days ending today, oldest first.
function lastSevenDays(today) {
  const days = []
  for (let offset = -6; offset <= 0; offset++) {
    const date = addDays(today, offset)
    const parsed = new Date(date + 'T00:00:00.000Z')
    const weekday = WEEKDAY_SHORT[parsed.getUTCDay()]
    days.push({
      date: date,
      label: offset === 0 ? 'Today' : weekday,
      weekday: weekday,
    })
  }
  return days
}

// The actual worked minutes for each of the 7 days. Days without a record stay
// null (no bar). Today's still-open record shows the elapsed time so far.
function buildWorkedHoursRows(days, today, items) {
  const byDate = new Map()
  for (const item of items) {
    byDate.set(item.workDate, item)
  }
  return days.map((day) => {
    const record = byDate.get(day.date)
    let minutes = null
    let isOpen = false
    if (record) {
      if (record.workedMinutes !== null && record.workedMinutes !== undefined) {
        minutes = record.workedMinutes
      } else if (record.isOpen && !record.isIncomplete && day.date === today && record.clockIn) {
        const start = new Date(record.clockIn).getTime()
        if (!Number.isNaN(start)) {
          minutes = Math.max(0, Math.round((Date.now() - start) / 60000))
          isOpen = true
        }
      }
    }
    return {
      date: day.date,
      label: day.label,
      minutes: minutes,
      hours: minutes === null ? null : Math.round((minutes / 60) * 100) / 100,
      isToday: day.date === today,
      isOpen: isOpen,
    }
  })
}

export function MyAttendanceSection({ data }) {
  const { can, user } = useSession()
  const today = todayInBangladesh()
  const days = lastSevenDays(today)
  const canView = can('attendance:view') && Boolean(data.me.employee)
  const attendance = useListAttendanceQuery(
    { from: days[0].date, to: today, limit: 100 },
    { skip: !canView },
  )

  const month = data.myAttendanceThisMonth
  let content
  if (!month) {
    content = (
      <EmptyState
        title="No attendance summary yet"
        text="Attendance figures appear once an employee record is linked to your account."
        className="py-8"
      />
    )
  } else {
    const parts = [
      { label: 'Present', value: month.present, hint: 'On time', color: 'bg-chart-2' },
      { label: 'Late', value: month.late, hint: 'After the grace period', color: 'bg-chart-4' },
      { label: 'Absent', value: month.absent, hint: 'Working day, no clock-in', color: 'bg-danger' },
      { label: 'Incomplete', value: month.incomplete, hint: 'No clock-out', color: 'bg-chart-3' },
    ]

    let chart = null
    if (canView) {
      let chartBody
      if (attendance.isLoading) {
        chartBody = <LoadingRows rows={2} className="p-0" />
      } else if (attendance.isError) {
        chartBody = <ErrorState error={attendance.error} onRetry={attendance.refetch} className="py-6" />
      } else {
        chartBody = <WorkedHoursChart rows={buildWorkedHoursRows(days, today, attendance.data.items)} />
      }
      chart = (
        <>
          <div className="border-t border-[#A3B6B0] dark:border-border/80" />
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-[15px] font-semibold tracking-[-0.01em] text-foreground">Last 7 days</h3>
              <p className="text-xs text-muted-foreground">Hours worked per day</p>
            </div>
            <div className="mt-2">{chartBody}</div>
          </div>
        </>
      )
    }

    content = (
      <div className="flex flex-col gap-5">
        <div>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-[15px] font-semibold tracking-[-0.01em] text-foreground">This month</h3>
            <p className="text-xs text-muted-foreground">From the 1st to today</p>
          </div>
          <SegmentBar parts={parts} />
        </div>
        {chart}
      </div>
    )
  }

  return (
    <Card className="flex min-w-0 flex-1 flex-col">
      <CardHeader>
        <div className="min-w-0">
          <CardTitle>My attendance</CardTitle>
          <CardDescription>This month's summary and the last 7 days</CardDescription>
        </div>
        {can('attendance:view') ? (
          <div className="ml-auto">
            <ViewAllLink to={myAttendancePath(user)}>View attendance</ViewAllLink>
          </div>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-1 flex-col rounded-b-xl bg-[#C3D1CC] shadow-[inset_0_1px_0_#9CB0AA] dark:bg-transparent dark:shadow-none">{content}</CardContent>
    </Card>
  )
}

// The next 7 days from My Schedule: shifts, holidays, leave, events (also on days
// off / holidays / leave), day off and no-shift entries.
export function UpcomingScheduleSection() {
  const { can } = useSession()
  const canView = can('roster:view')
  const from = todayInBangladesh()
  const to = addDays(from, 6)
  const schedule = useGetMyScheduleQuery({ from: from, to: to }, { skip: !canView })

  let content
  if (!canView) {
    content = <p className="text-sm text-muted-foreground">Your schedule is not available for this account.</p>
  } else if (schedule.isLoading) {
    content = <LoadingRows rows={4} className="p-0" />
  } else if (schedule.isError) {
    content = <ErrorState error={schedule.error} onRetry={schedule.refetch} className="py-6" />
  } else if (!schedule.data.hasEmployeeRecord) {
    content = <p className="text-sm text-muted-foreground">Your schedule appears once an employee record is linked to your account.</p>
  } else if (schedule.data.days.length === 0) {
    content = <EmptyState title="Nothing scheduled" text="Your upcoming shifts appear here." className="py-8" />
  } else {
    content = (
      <ol className="flex flex-col">
        {schedule.data.days.map((day, index) => {
          const date = new Date(day.date + 'T00:00:00.000Z')
          const isToday = day.date === from
          const isLast = index === schedule.data.days.length - 1
          const dateLabel = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })
          return (
            <li key={day.date} className="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-3">
              <div className="pt-0.5 text-right">
                <p className={cn('text-xs font-semibold', isToday ? 'text-accent' : 'text-foreground')}>
                  {WEEKDAY_SHORT[date.getUTCDay()]}
                </p>
                <p className="text-[11px] text-muted-foreground">{dateLabel}</p>
              </div>
              <div className={cn('relative border-l border-[#C0B29E] pl-4 dark:border-border/80', isLast ? 'pb-0' : 'pb-3.5')}>
                <span
                  className={cn(
                    'absolute top-1.5 -left-[4.5px] size-2 rounded-full ring-4 ring-[#DDD3C2] dark:ring-card',
                    isToday ? 'bg-accent' : 'bg-border',
                  )}
                  aria-hidden="true"
                />
                {day.items.length === 0 ? (
                  <span className="text-xs text-muted-foreground">Nothing scheduled</span>
                ) : (
                  <div className="flex flex-col items-start gap-1">
                    {day.items.map((item, itemIndex) => (
                      <ScheduleItem key={item.type + '-' + itemIndex} item={item} compact />
                    ))}
                  </div>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    )
  }

  return (
    <Card className="flex min-w-0 flex-1 flex-col">
      <CardHeader>
        <div className="min-w-0">
          <CardTitle>Upcoming schedule</CardTitle>
          <CardDescription>Next 7 days</CardDescription>
        </div>
        {canView ? (
          <div className="ml-auto">
            <ViewAllLink to="/schedule">View schedule</ViewAllLink>
          </div>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-1 flex-col rounded-b-xl bg-[#DDD3C2] shadow-[inset_0_1px_0_#C0B29E] dark:bg-transparent dark:shadow-none">{content}</CardContent>
    </Card>
  )
}

// ---- Bottom row: My tasks (6 cols) + Announcements (6 cols) ----

export function MyTasksSection() {
  const { can } = useSession()
  const canView = can('dashboard:view')
  const summary = useGetTaskSummaryQuery({ view: 'mine' }, { skip: !canView })
  const tasks = useListTasksQuery({ view: 'mine', status: 'open', limit: 3 }, { skip: !canView })
  if (!canView) {
    return null
  }

  const taskSummary = summary.data
  const openCount = taskSummary
    ? (taskSummary.assigned || 0) + (taskSummary.pending || 0) + (taskSummary.ongoing || 0) + (taskSummary.in_review || 0)
    : null

  const attention = []
  if (taskSummary) {
    if (taskSummary.overdue > 0) {
      attention.push({ key: 'overdue', label: taskSummary.overdue + ' overdue', variant: 'danger' })
    }
    if (taskSummary.dueSoon > 0) {
      attention.push({ key: 'dueSoon', label: taskSummary.dueSoon + ' due soon', variant: 'warning' })
    }
    if (taskSummary.returned > 0) {
      attention.push({ key: 'returned', label: taskSummary.returned + ' returned', variant: 'danger' })
    }
  }

  let list
  if (tasks.isLoading) {
    list = <LoadingRows rows={3} className="p-0" />
  } else if (tasks.isError) {
    list = <ErrorState error={tasks.error} onRetry={tasks.refetch} className="py-6" />
  } else if (tasks.data.items.length === 0) {
    list = <EmptyState title="No open tasks" text="Tasks assigned to you appear here." className="py-8" />
  } else {
    list = (
      <ul className="-my-1 divide-y divide-[#C6AC7C] dark:divide-border/70">
        {tasks.data.items.map((task) => (
          <li key={task.id}>
            <Link
              to={'/tasks?open=' + encodeURIComponent(task.id)}
              className="group -mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-3 transition-colors hover:bg-[#D6BE8C]/75 focus-visible:bg-[#D6BE8C]/75 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset dark:hover:bg-muted/50 dark:focus-visible:bg-muted/50"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-foreground">{task.title}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  <DueDateText task={task} />
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-2">
                <TaskStatusBadge status={task.status} />
                <ChevronRightIcon
                  className="size-4 text-muted-foreground opacity-60 transition-opacity group-hover:opacity-100"
                  aria-hidden="true"
                />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <Card className="flex min-w-0 flex-1 flex-col">
      <CardHeader>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <CardTitle>My tasks</CardTitle>
            {openCount !== null ? (
              <span
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ring-1 ring-inset',
                  openCount > 0
                    ? 'bg-[#D6BE8C] text-[#5B4114] ring-highlight/35 dark:bg-highlight-soft dark:text-highlight-foreground'
                    : 'bg-muted text-muted-foreground ring-border/80',
                )}
              >
                {openCount}
              </span>
            ) : null}
          </div>
          <CardDescription>Nearest open tasks assigned to you</CardDescription>
        </div>
        <div className="ml-auto">
          <ViewAllLink to="/tasks">View tasks</ViewAllLink>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3 rounded-b-xl bg-[#E0CEAC] shadow-[inset_0_1px_0_#C0A576] dark:bg-transparent dark:shadow-none">
        {attention.length > 0 ? (
          <ul className="flex flex-wrap gap-2" aria-label="Tasks needing attention">
            {attention.map((chip) => (
              <li key={chip.key}>
                <Badge variant={chip.variant}>{chip.label}</Badge>
              </li>
            ))}
          </ul>
        ) : null}
        {list}
      </CardContent>
    </Card>
  )
}

export function EmployeeAnnouncementsSection() {
  const announcements = useListAnnouncementsQuery({ limit: 3 })

  let content
  if (announcements.isLoading) {
    content = <LoadingRows rows={3} className="p-0" />
  } else if (announcements.isError) {
    content = <ErrorState error={announcements.error} onRetry={announcements.refetch} className="py-6" />
  } else {
    content = <AnnouncementRows announcements={announcements.data.items} emptyText="No announcements right now." />
  }

  return (
    <Card className="flex min-w-0 flex-1 flex-col">
      <CardHeader>
        <div className="min-w-0">
          <CardTitle>Announcements</CardTitle>
          <CardDescription>Latest company updates</CardDescription>
        </div>
        <div className="ml-auto">
          <ViewAllLink to="/announcements" />
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col rounded-b-xl bg-[#DDD3C2] shadow-[inset_0_1px_0_#C0B29E] dark:bg-transparent dark:shadow-none">{content}</CardContent>
    </Card>
  )
}
