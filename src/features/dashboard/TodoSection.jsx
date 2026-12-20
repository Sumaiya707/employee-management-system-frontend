// What waits for HR or the Super Admin: payroll that needs work, and pending
// leave requests. Nothing is decided here: every row opens the page where the
// work is done. Under the list: the AI Work Coordinator counts (MonitorSummary).
// Shown as the FocusCard: the section that stands out, first in the main column.
import { ChevronRightIcon, SparklesIcon } from 'lucide-react'
import { Link } from 'react-router'
import { ErrorState, LoadingRows } from '@/components/QueryState'
import { LeaveStatusBadge } from '@/components/StatusBadges'
import { useSession } from '@/features/auth/useSession'
import { useListLeavesQuery } from '@/features/leave/leaveApi'
import { useListMonitorCasesQuery } from '@/features/monitor/monitorApi'
import { groupCases } from '@/features/monitor/monitorLabels'
import { GROUP_LABELS } from '@/features/payroll/payrollLabels'
import { useListPayrollRunsQuery } from '@/features/payroll/payrollApi'
import { RunStatusBadge } from '@/features/payroll/RunStatusBadge'
import { formatDate, formatMonth, fullName } from '@/lib/format'
import { cn } from '@/lib/utils'
import { FocusCard, ViewAllLink } from './cards'

// What this user should do with a payroll, or null when there is nothing to do.
function payrollTask(run, canManage, isSuperAdmin) {
  if (run.status === 'draft' && canManage) {
    return 'Finish and submit'
  }
  if (run.status === 'returned' && canManage) {
    return 'Correct and submit again'
  }
  // Only the Super Admin approves.
  if (run.status === 'submitted' && isSuperAdmin) {
    return 'Check and approve'
  }
  return null
}

// One thing to do: a link with a title, a small text and a status badge.
function TodoRow({ to, title, text, badge }) {
  return (
    <li>
      <Link
        to={to}
        className="group flex items-center gap-3 rounded-sm py-3 transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">{title}</span>
          <span className="block text-xs text-muted-foreground">{text}</span>
        </span>
        {badge}
        {/* The arrow moves a little to the right on hover. */}
        <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </Link>
    </li>
  )
}

// The two AI Work Coordinator tile colours (soft tints, with a light and a dark version):
//   petrol      "Needs your attention" (the theme's accent colours)
//   muted blue  "Waiting on others". The theme has no blue, so Tailwind's "sky"
//               colours are used here, very lightly, with their own dark-mode version.
const TILE_TONES = {
  petrol: 'border-accent/25 bg-accent-soft hover:bg-accent-soft/70',
  blue: 'border-sky-200 bg-sky-50 hover:bg-sky-100/70 dark:border-sky-400/20 dark:bg-sky-400/10 dark:hover:bg-sky-400/15',
}

// One AI Work Coordinator number: a link with the number, a label and a short hint.
// tone: "petrol" or "blue" (see TILE_TONES).
function MonitorTile({ to, value, label, hint, tone }) {
  return (
    <Link
      to={to}
      className={cn(
        'block rounded-md border p-3 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        TILE_TONES[tone],
      )}
    >
      <span className="block text-2xl font-semibold tracking-tight tabular-nums">{value}</span>
      <span className="mt-0.5 block text-sm font-medium">{label}</span>
      <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span>
    </Link>
  )
}

// The AI Work Coordinator in two numbers that are never added together:
//   Needs your attention  open cases THIS user can act on
//   Waiting on others     every other active case they can see (someone else acts,
//                         or a request already waits for a decision)
// The backend decides which cases this user may see and whether they can act on
// each one (canAct); groupCases sorts them exactly like the AI Work Coordinator page does.
// Only the counts are shown here: names and details stay on the AI Work Coordinator page.
// "active" is the same request the AI Work Coordinator page makes, so both share one answer.
function MonitorSummary() {
  const active = useListMonitorCasesQuery('active')

  let content
  if (active.isLoading) {
    content = <LoadingRows rows={1} className="p-0" />
  } else if (active.isError) {
    content = (
      <p className="text-small text-muted-foreground">
        The AI Work Coordinator could not be loaded right now.{' '}
        <Link to="/ai-work-coordinator?tab=needs-attention" className="text-accent underline-offset-4 hover:underline">
          Open AI Work Coordinator
        </Link>
      </p>
    )
  } else {
    const groups = groupCases(active.data, [])
    const needsCount = groups.needsYou.length
    // One case: open it directly. More: open the AI Work Coordinator list.
    let needsLink = '/ai-work-coordinator?tab=needs-attention'
    if (needsCount === 1) {
      needsLink = '/ai-work-coordinator/' + groups.needsYou[0].id
    }
    content = (
      <div className="grid grid-cols-2 gap-3">
        <MonitorTile
          to={needsLink}
          value={needsCount}
          label="Needs your attention"
          hint="Open problems you can fix"
          tone="petrol"
        />
        <MonitorTile to="/ai-work-coordinator?tab=needs-attention" value={groups.waiting.length} label="Waiting on others" hint="Someone else acts, or a request already waits" tone="blue" />
      </div>
    )
  }

  return (
    <div className="mt-6 border-t border-warning/20 pt-4">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
        <SparklesIcon className="size-4 text-accent" aria-hidden="true" />
        AI Work Coordinator
      </h3>
      {content}
    </div>
  )
}

// For example "Casual Leave · 14 Dec 2026 – 15 Dec 2026 · 2 days".
function leaveText(leave) {
  let dates = formatDate(leave.startDate)
  if (leave.endDate !== leave.startDate) {
    dates = dates + ' – ' + formatDate(leave.endDate)
  }
  return leave.leaveTypeName + ' · ' + dates + ' · ' + leave.days + (leave.days === 1 ? ' day' : ' days')
}

export function TodoSection({ title }) {
  const { user, can, isSuperAdmin } = useSession()
  const seesLeave = can('leave:view')
  const seesPayroll = can('payroll:view') && ['super_admin', 'hr'].includes(user.role.key)
  const leaves = useListLeavesQuery({ status: 'pending', limit: 5 }, { skip: !seesLeave })
  const runs = useListPayrollRunsQuery(undefined, { skip: !seesPayroll })

  if (leaves.isLoading || runs.isLoading) {
    return (
      <FocusCard title={title}>
        <LoadingRows rows={3} className="p-0" />
      </FocusCard>
    )
  }

  // The payrolls this user must work on.
  const payrollTodos = []
  if (runs.data) {
    for (const run of runs.data) {
      const task = payrollTask(run, can('payroll:manage'), isSuperAdmin)
      if (task) {
        payrollTodos.push({ run: run, task: task })
      }
    }
  }

  // The first pending leave requests, and how many there are in total.
  let leaveItems = []
  let pendingCount = 0
  if (leaves.data) {
    leaveItems = leaves.data.items
    pendingCount = leaves.data.meta.total
  }

  const hasRows = payrollTodos.length > 0 || leaveItems.length > 0
  const hasError = leaves.isError || runs.isError

  let leaveLink = null
  if (pendingCount > 0) {
    leaveLink = <ViewAllLink to="/leave?status=pending">Pending leave ({pendingCount})</ViewAllLink>
  }

  return (
    // The badge counts every waiting item: payrolls plus ALL pending leave requests.
    <FocusCard title={title} action={leaveLink} count={payrollTodos.length + pendingCount}>
      {leaves.isError ? <ErrorState error={leaves.error} onRetry={leaves.refetch} className="py-6" /> : null}
      {runs.isError ? <ErrorState error={runs.error} onRetry={runs.refetch} className="py-6" /> : null}
      {!hasRows && !hasError ? <p className="text-sm text-muted-foreground">No leave requests or payroll work are waiting for you.</p> : null}
      {hasRows ? (
        <ul className="-my-3 divide-y">
          {payrollTodos.map(({ run, task }) => (
            <TodoRow
              key={run.id}
              to={'/payroll/' + run.id}
              title={'Payroll · ' + formatMonth(run.month)}
              text={task + ' · ' + GROUP_LABELS[run.group]}
              badge={<RunStatusBadge status={run.status} />}
            />
          ))}
          {leaveItems.map((leave) => (
            <TodoRow
              key={leave.id}
              to="/leave?status=pending"
              title={fullName(leave.employee)}
              text={leaveText(leave)}
              badge={<LeaveStatusBadge status={leave.status} />}
            />
          ))}
        </ul>
      ) : null}
      <MonitorSummary />
    </FocusCard>
  )
}
