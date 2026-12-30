// Main purpose: Show leave balances as simple horizontal bars on the dashboard.
// Leave balance as bars (GET /api/leaves/balances): the own balance on the dashboard
// (employeeId is optional; the backend checks who may see it).
// The full table with other years and exports is on the Leave page.
import { ErrorState, LoadingRows } from '@/components/QueryState'
import { useGetLeaveBalancesQuery } from './leaveApi'

// How wide a part of the bar is. Never more than the whole bar.
function percentOf(days, allowance) {
  if (allowance <= 0) {
    return 0
  }
  return Math.min(100, (days / allowance) * 100)
}

// "9 of 14 days left", "No limit" or "2 days over the allowance".
function remainingText(row) {
  if (row.remainingDays === null) {
    return 'No limit'
  }
  if (row.remainingDays < 0) {
    const over = -row.remainingDays
    return over + (over === 1 ? ' day' : ' days') + ' over the allowance'
  }
  return row.remainingDays + ' of ' + row.allowanceDays + ' days left'
}

// Shows one leave type with its remaining text and a two-color usage bar.
function BalanceRow({ row }) {
  // Build the "used" summary and add pending days when they exist.
  let usedText = row.approvedDays + ' used'
  if (row.pendingDays > 0) {
    usedText = usedText + ', ' + row.pendingDays + ' waiting for a decision'
  }
  // Calculate bar widths so used and pending parts never exceed the full bar.
  const usedPercent = percentOf(row.approvedDays, row.allowanceDays)
  const pendingPercent = Math.min(100 - usedPercent, percentOf(row.pendingDays, row.allowanceDays))
  const isOver = row.remainingDays !== null && row.remainingDays < 0

  return (
    <li>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">{row.name}</span>
        <span className={isOver ? 'text-danger' : 'text-muted-foreground'}>{remainingText(row)}</span>
      </div>
      {row.allowanceDays !== null ? (
        <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <div className="bg-accent" style={{ width: usedPercent + '%' }} />
          <div className="bg-warning-soft dark:bg-warning" style={{ width: pendingPercent + '%' }} />
        </div>
      ) : null}
      <p className="mt-1 text-xs text-muted-foreground">{usedText}</p>
    </li>
  )
}

//   compact  optional: true for the Employee Dashboard card (slightly tighter rows)
export function LeaveBalanceBars({ employeeId, compact = false }) {
  // Load this year's balances; the backend decides whose balance may be seen.
  const balances = useGetLeaveBalancesQuery({ employeeId: employeeId, year: new Date().getFullYear() })

  // Show loading, error, or helpful empty messages before the bars.
  if (balances.isLoading) {
    return <LoadingRows rows={3} className="p-0" />
  }
  if (balances.isError) {
    return <ErrorState error={balances.error} onRetry={balances.refetch} className="py-6" />
  }
  if (balances.data.employee === null) {
    return <p className="text-sm text-muted-foreground">No employee record is linked to this account, so there is no leave balance.</p>
  }
  if (balances.data.balances.length === 0) {
    return <p className="text-sm text-muted-foreground">No leave types are available yet.</p>
  }
  return (
    <ul className={compact ? 'flex flex-col gap-3' : 'flex flex-col gap-4'}>
      {balances.data.balances.map((row) => (
        <BalanceRow key={row.code} row={row} />
      ))}
    </ul>
  )
}
