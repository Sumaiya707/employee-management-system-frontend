// Main purpose: Lists pending leave requests that need attention from HR or Super Admin.
// What waits for HR or the Super Admin: pending leave requests. Nothing is
// decided here: every row opens the page where the work is done.
// Styled as the same dashboard card as the Employee Dashboard sections.
import { ChevronRightIcon } from 'lucide-react'
import { Link } from 'react-router'
import { ErrorState, LoadingRows } from '@/components/QueryState'
import { LeaveStatusBadge } from '@/components/StatusBadges'
import { useSession } from '@/features/auth/useSession'
import { useListLeavesQuery } from '@/features/leave/leaveApi'
import { formatDate, fullName } from '@/lib/format'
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

// For example "Casual Leave ? 14 Dec 2026 ? 15 Dec 2026 ? 2 days".
function leaveText(leave) {
  // Add an end date only when the leave covers more than one day.
  let dates = formatDate(leave.startDate)
  if (leave.endDate !== leave.startDate) {
    dates = dates + ' ? ' + formatDate(leave.endDate)
  }
  return leave.leaveTypeName + ' ? ' + dates + ' ? ' + leave.days + (leave.days === 1 ? ' day' : ' days')
}

export function TodoSection({ title }) {
  // Check leave permission before loading pending requests.
  const { can } = useSession()
  const seesLeave = can('leave:view')
  // leave:view না থাকলে লিস্ট লোডই হয় না।
  const leaves = useListLeavesQuery({ status: 'pending', limit: 5 }, { skip: !seesLeave })

  // Show placeholder rows while the pending requests load.
  if (leaves.isLoading) {
    return (
      <SectionCard title={title} description="Pending leave requests">
        <LoadingRows rows={3} className="p-0" />
      </SectionCard>
    )
  }

  // The first pending leave requests, and how many there are in total.
  // প্রথম ৫টি রেকর্ড আর মোট সংখ্যা আলাদা রাখা হয়।
  let leaveItems = []
  let pendingCount = 0
  if (leaves.data) {
    leaveItems = leaves.data.items
    pendingCount = leaves.data.meta.total
  }

  // কিছু আছে কি না ও এরর আছে কি না আলাদা করা হয়।
  const hasRows = leaveItems.length > 0
  const hasError = leaves.isError

  // কোনো pending থাকলে "Review leave" লিংক দেখায়।
  let leaveLink = null
  if (pendingCount > 0) {
    leaveLink = <ViewAllLink to="/leave?view=history&status=pending">Review leave</ViewAllLink>
  }

  // কার্ডে এরর, খালি অবস্থা বা লিস্ট উপযুক্তভাবে দেখায়।
  return (
    // The badge counts all pending leave requests.
    <SectionCard
      title={title}
      description="Pending leave requests"
      action={leaveLink}
      count={pendingCount}
    >
      {leaves.isError ? <ErrorState error={leaves.error} onRetry={leaves.refetch} className="py-6" /> : null}
      {!hasRows && !hasError ? <p className="text-sm text-muted-foreground">No leave requests are waiting for you.</p> : null}
      {hasRows ? (
        <ul className="-my-1 divide-y divide-border/70 dark:divide-border">
          {leaveItems.map((leave) => (
            <TodoRow
              key={leave.id}
              to="/leave?view=history&status=pending"
              title={fullName(leave.employee)}
              text={leaveText(leave)}
              badge={<LeaveStatusBadge status={leave.status} />}
            />
          ))}
        </ul>
      ) : null}
    </SectionCard>
  )
}
