// Main purpose: Show a short list of recent leave requests for dashboard cards.
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { LeaveStatusBadge } from '@/components/StatusBadges'
import { formatDate, fullName } from '@/lib/format'
import { useListLeavesQuery } from './leaveApi'

// A short list of leave requests for dashboards (GET /api/leaves, scoped by the backend).
//   excludeEmployeeId  leave out this employee's own requests
export function RecentLeaveList({ params, showEmployee = false, excludeEmployeeId, emptyTitle = 'No leave requests', emptyText }) {
  // Load the five most recent requests that match the given filters.
  const leaves = useListLeavesQuery({ limit: 5, ...params })

  // Show loading and error states before the list.
  if (leaves.isLoading) return <LoadingRows rows={3} className="p-0" />
  if (leaves.isError) return <ErrorState error={leaves.error} onRetry={leaves.refetch} className="py-6" />

  // Optionally hide the current employee's own requests from the list.
  let items = leaves.data.items
  if (excludeEmployeeId) {
    items = items.filter((leave) => !leave.employee || leave.employee.id !== excludeEmployeeId)
  }
  if (items.length === 0) return <EmptyState title={emptyTitle} text={emptyText} className="py-8" />

  return (
    <ul className="-my-2 divide-y">
      {items.map((leave) => (
        <li key={leave.id} className="flex items-center justify-between gap-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">
              {showEmployee ? fullName(leave.employee) + ' · ' : ''}
              {leave.leaveTypeName}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {formatDate(leave.startDate)}
              {leave.endDate !== leave.startDate ? ' – ' + formatDate(leave.endDate) : ''} · {leave.days} {leave.days === 1 ? 'day' : 'days'}
            </p>
          </div>
          <LeaveStatusBadge status={leave.status} />
        </li>
      ))}
    </ul>
  )
}
