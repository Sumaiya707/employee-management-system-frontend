// What waits for HR or the Super Admin: pending leave requests. Nothing is
// decided here: every row opens the page where the work is done. Under the
// list: the AI Work Coordinator counts (MonitorSummary).
// Styled as the same dashboard card as the Employee Dashboard sections.
import { ChevronRightIcon, SparklesIcon } from 'lucide-react'
import { Link } from 'react-router'
import { ErrorState, LoadingRows } from '@/components/QueryState'
import { LeaveStatusBadge } from '@/components/StatusBadges'
import { useSession } from '@/features/auth/useSession'
import { useListLeavesQuery } from '@/features/leave/leaveApi'
import { useListMonitorCasesQuery } from '@/features/monitor/monitorApi'
import { groupCases } from '@/features/monitor/monitorLabels'
import { formatDate, fullName } from '@/lib/format'
import { cn } from '@/lib/utils'
import { SectionCard, ViewAllLink } from './cards'

// One thing to do: a link with a title, a small text and a status badge.
function TodoRow({ to, title, text, badge }) {
  return (
    <li>
      <Link
        to={to}
        className="group -mx-2 flex items-center gap-3 rounded-md px-2 py-3 transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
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

// The two AI Work Coordinator tile colours: signal lime for attention and
// district black for waiting. Dark mode keeps the existing accent-soft and
// verified-surface styles.
const TILE_TONES = {
  attention: {
    card: 'border-[#a3d823] bg-[#c2ff36] hover:bg-[#b5ef27] dark:border-accent/25 dark:bg-accent-soft dark:hover:bg-accent-soft/75',
    value: 'text-[#050606] dark:text-foreground',
    label: 'text-[#050606] dark:text-foreground',
    hint: 'text-[#050606]/75 dark:text-muted-foreground',
  },
  glacier: {
    card: 'border-[#050606] bg-[#050606] hover:bg-[#111413] dark:border-verified-border dark:bg-verified-surface dark:hover:bg-verified-surface/75',
    value: 'text-[#c2ff36] dark:text-foreground',
    label: 'text-[#f4f4f1] dark:text-foreground',
    hint: 'text-[#f4f4f1]/75 dark:text-muted-foreground',
  },
}

// One AI Work Coordinator number: a link with the number, a label and a short hint.
// tone: "attention" or "glacier" (see TILE_TONES).
function MonitorTile({ to, value, label, hint, tone }) {
  const colours = TILE_TONES[tone]
  return (
    <Link
      to={to}
      className={cn(
        'block rounded-lg border p-4 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        colours.card,
      )}
    >
      <span className={cn('block font-display text-2xl leading-none font-semibold tracking-[-0.02em] tabular-nums', colours.value)}>{value}</span>
      <span className={cn('mt-2 block text-sm font-medium', colours.label)}>{label}</span>
      <span className={cn('mt-0.5 block text-xs leading-relaxed', colours.hint)}>{hint}</span>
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
          tone="attention"
        />
        <MonitorTile to="/ai-work-coordinator?tab=needs-attention" value={groups.waiting.length} label="Waiting on others" hint="Someone else acts, or a request already waits" tone="glacier" />
      </div>
    )
  }

  return (
    <div className="mt-6 border-t border-border/80 pt-4">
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
  const { can } = useSession()
  const seesLeave = can('leave:view')
  const leaves = useListLeavesQuery({ status: 'pending', limit: 5 }, { skip: !seesLeave })

  if (leaves.isLoading) {
    return (
      <SectionCard title={title} description="Pending leave requests and AI Work Coordinator cases">
        <LoadingRows rows={3} className="p-0" />
      </SectionCard>
    )
  }

  // The first pending leave requests, and how many there are in total.
  let leaveItems = []
  let pendingCount = 0
  if (leaves.data) {
    leaveItems = leaves.data.items
    pendingCount = leaves.data.meta.total
  }

  const hasRows = leaveItems.length > 0
  const hasError = leaves.isError

  let leaveLink = null
  if (pendingCount > 0) {
    leaveLink = <ViewAllLink to="/leave?status=pending">Review leave</ViewAllLink>
  }

  return (
    // The badge counts every waiting item: all pending leave requests.
    <SectionCard
      title={title}
      description="Pending leave requests and AI Work Coordinator cases"
      action={leaveLink}
      count={pendingCount}
    >
      {leaves.isError ? <ErrorState error={leaves.error} onRetry={leaves.refetch} className="py-6" /> : null}
      {!hasRows && !hasError ? <p className="text-sm text-muted-foreground">No leave requests are waiting for you.</p> : null}
      {hasRows ? (
        <ul className="-my-1 divide-y divide-border/70">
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
    </SectionCard>
  )
}
