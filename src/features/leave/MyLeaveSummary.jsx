// The top of My Leave: three small cards, and the full balance table on demand.
import { CalendarCheckIcon, ChevronDownIcon, ChevronUpIcon, Clock3Icon, WalletCardsIcon } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { todayInBangladesh } from '@/lib/calendarDates'
import { formatDate } from '@/lib/format'
import { LeaveBalanceTable } from './LeaveBalanceTable'
import { useGetLeaveBalancesQuery, useListLeavesQuery } from './leaveApi'

// One card. query = the request that loads it (loading and error are shown here).
function SummaryCard({ icon: Icon, label, query, children }) {
  let content = children
  if (query.isLoading || query.isUninitialized) {
    content = <Skeleton className="h-6 w-24" />
  } else if (query.isError) {
    content = <p className="text-sm text-muted-foreground">Could not be loaded.</p>
  }
  return (
    <Card className="h-full p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-[13px] text-muted-foreground">
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        {label}
      </h2>
      <div className="mt-3">{content}</div>
    </Card>
  )
}

// The big line of a card, with a small explanation below.
function Value({ text, hint }) {
  return (
    <>
      <p className="text-lg font-semibold tabular-nums sm:text-xl">{text}</p>
      <p className="mt-0.5 text-[13px] text-muted-foreground">{hint}</p>
    </>
  )
}

// "5 days left", "No days left" or "1 day over"
function daysLeftText(days) {
  if (days === 0) {
    return 'No days left'
  }
  const count = Math.abs(days)
  return count + (count === 1 ? ' day' : ' days') + (days < 0 ? ' over' : ' left')
}

// The yearly leave types (for example Casual and Sick Leave), at most three.
// All types, also the special ones, are in the full table.
function YearlyBalance({ balances }) {
  const yearly = balances.filter((row) => row.allowanceRule === 'per_year')
  if (yearly.length === 0) {
    return <p className="text-sm text-muted-foreground">No yearly leave types.</p>
  }
  return (
    <>
      <ul className="flex flex-col gap-1.5 text-sm">
        {yearly.slice(0, 3).map((row) => (
          <li key={row.code} className="flex justify-between gap-3">
            <span className="min-w-0">{row.name}</span>
            <span className={row.remainingDays < 0 ? 'shrink-0 font-semibold text-danger' : 'shrink-0 font-semibold'}>{daysLeftText(row.remainingDays)}</span>
          </li>
        ))}
      </ul>
      {yearly.length > 3 ? <p className="mt-1.5 text-[13px] text-muted-foreground">and {yearly.length - 3} more</p> : null}
    </>
  )
}

// employeeId = the own employee record (null while it is not known yet).
export function MyLeaveSummary({ employeeId }) {
  const [showBalance, setShowBalance] = useState(false)
  const today = todayInBangladesh()
  const notReady = { skip: employeeId === null }

  const balances = useGetLeaveBalancesQuery({ year: new Date().getFullYear() })
  // Only the total number is needed, so one request per page is enough.
  const pending = useListLeavesQuery({ employeeId: employeeId, status: 'pending', limit: 1 }, notReady)
  // The first approved leave that is not over yet.
  const upcoming = useListLeavesQuery({ employeeId: employeeId, status: 'approved', from: today, sort: 'startDate', limit: 1 }, notReady)

  let pendingContent = null
  if (pending.data) {
    const count = pending.data.meta.total
    pendingContent = <Value text={count === 1 ? '1 request' : count + ' requests'} hint={count === 0 ? 'Nothing is waiting' : 'Not approved or rejected yet'} />
  }

  let nextLabel = 'Next leave'
  let nextContent = <Value text="None planned" hint="No approved leave ahead" />
  if (upcoming.data && upcoming.data.items.length > 0) {
    const leave = upcoming.data.items[0]
    let dates = formatDate(leave.startDate)
    if (leave.endDate !== leave.startDate) {
      dates = dates + ' – ' + formatDate(leave.endDate)
    }
    if (leave.startDate <= today) {
      nextLabel = 'On leave now'
    }
    nextContent = <Value text={leave.leaveTypeName} hint={dates} />
  }

  return (
    <section className="mb-6" aria-label="Leave summary">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {employeeId !== null ? (
          <>
            <SummaryCard icon={Clock3Icon} label="Waiting for a decision" query={pending}>
              {pendingContent}
            </SummaryCard>
            <SummaryCard icon={CalendarCheckIcon} label={nextLabel} query={upcoming}>
              {nextContent}
            </SummaryCard>
          </>
        ) : null}
        <div className="col-span-2 lg:col-span-1">
          <SummaryCard icon={WalletCardsIcon} label="Yearly leave left" query={balances}>
            {balances.data ? <YearlyBalance balances={balances.data.balances} /> : null}
          </SummaryCard>
        </div>
      </div>

      <Button variant="outline" className="mt-4 w-full sm:w-auto" aria-expanded={showBalance} onClick={() => setShowBalance(!showBalance)}>
        {showBalance ? <ChevronUpIcon aria-hidden="true" /> : <ChevronDownIcon aria-hidden="true" />}
        {showBalance ? 'Hide Leave Balance' : 'View Leave Balance'}
      </Button>
      {showBalance ? (
        <div className="mt-4">
          <LeaveBalanceTable showExport />
        </div>
      ) : null}
    </section>
  )
}
