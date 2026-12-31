
// Main purpose: Employee Dashboard-এর My Workday এবং My Tasks sections manage করে।

import { ChevronRightIcon } from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { TodayAttendanceCard } from '@/features/attendance/TodayAttendanceCard'
import { useSession } from '@/features/auth/useSession'
import { DueDateText, TaskStatusBadge } from '@/features/tasks/TaskBadges'
import { useGetTaskSummaryQuery, useListTasksQuery } from '@/features/tasks/tasksApi'
import { shiftTimeText } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ViewAllLink } from './cards'

// My Workday: আজকের shift এবং attendance information একসাথে দেখায়।
export function MyWorkdaySection({ data }) {
  const { can } = useSession()

  // আজকের shift থাকলে name এবং working time দেখাবে।
  let shiftText = 'No shift today'
  if (data.me.todayShift) {
    shiftText = data.me.todayShift.name + ' · ' + shiftTimeText(data.me.todayShift)
  }
  const shift = <span className="flex flex-wrap items-center gap-x-2">{shiftText}</span>

  // Attendance clock করার permission এবং Employee record Check করে।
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
            <CardDescription>Today's attendance</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col">{message}</CardContent>
      </Card>
    )
  }

  // Permission থাকলে TodayAttendanceCard-এর মাধ্যমে clock-in/out information দেখায়।
  return (
    <Card className="flex min-w-0 flex-1 flex-col overflow-hidden">
      <TodayAttendanceCard title="My workday" shift={shift} variant="workday" />
    </Card>
  )
}

// My Tasks: Employee-এর নিজের open tasks এবং attention-needed information দেখায়।
export function MyTasksSection() {
  const { can } = useSession()
  const canView = can('dashboard:view')

  // Dashboard permission না থাকলে task API query run করবে না।
  const summary = useGetTaskSummaryQuery({ view: 'mine' }, { skip: !canView })
  const tasks = useListTasksQuery({ view: 'mine', status: 'open', limit: 3 }, { skip: !canView })

  if (!canView) {
    return null
  }

  const taskSummary = summary.data

  // Assigned, pending, ongoing এবং review-তে থাকা task-এর total count।
  const openCount = taskSummary
    ? (taskSummary.assigned || 0) + (taskSummary.pending || 0) + (taskSummary.ongoing || 0) + (taskSummary.in_review || 0)
    : null

  // Overdue, due soon এবং returned task থাকলে আলাদা attention badge দেখায়।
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

  // API data আসার সময় Loading, error হলে Error এবং task না থাকলে Empty State দেখায়।
  let list
  if (tasks.isLoading) {
    list = <LoadingRows rows={3} className="p-0" />
  } else if (tasks.isError) {
    list = <ErrorState error={tasks.error} onRetry={tasks.refetch} className="py-6" />
  } else if (tasks.data.items.length === 0) {
    list = <EmptyState title="No open tasks" text="Tasks assigned to you appear here." className="py-8" />
  } else {
    // সর্বোচ্চ তিনটি open task দেখায়; task click করলে তার details open হয়।
    list = (
      <ul className="-my-1 divide-y divide-border/70 dark:divide-border">
        {tasks.data.items.map((task) => (
          <li key={task.id}>
            <Link
              to={'/tasks?open=' + encodeURIComponent(task.id)}
              className="group -mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-3 transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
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

  // My Tasks card-এর header, total count, attention badges এবং task list দেখায়।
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
                    ? 'bg-highlight-soft text-highlight-foreground ring-highlight/35'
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
      <CardContent className="flex flex-1 flex-col gap-3">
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
