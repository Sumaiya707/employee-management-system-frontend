// The leave approval inbox (HR, Super Admin and Department Heads): the pending
// requests on the left, the chosen one with Approve / Reject on the right.
// Phones and tablets show the list first, then the chosen request.
//   ownEmployeeId  the user's own employee record id, or null. Own requests are
//                  left out: nobody decides their own leave.
import { ArrowLeftIcon, ChevronRightIcon } from 'lucide-react'
import { useState } from 'react'
import { ListToolbar, SearchBox } from '@/components/ListToolbar'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { UserAvatar } from '@/components/UserAvatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { formatDate, fullName } from '@/lib/format'
import { timeAgo } from '@/lib/relativeTime'
import { cn } from '@/lib/utils'
import { LeaveDetails } from './LeaveDetailsDialog'
import { useListLeavesQuery } from './leaveApi'
import { INBOX_QUERY, leavesToDecide } from './leaveInboxList'

function InboxRow({ leave, isSelected, onSelect }) {
  let dates = formatDate(leave.startDate)
  if (leave.endDate !== leave.startDate) {
    dates = dates + ' – ' + formatDate(leave.endDate)
  }
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        aria-current={isSelected ? 'true' : undefined}
        className={cn(
          'group flex w-full items-start gap-3 border-l-2 border-l-transparent px-4 py-3 text-left transition-colors hover:bg-accent-soft/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset dark:hover:bg-accent-soft/50',
          // The open request: a petrol edge and a soft petrol tint (wide screens).
          isSelected && 'lg:border-l-accent lg:bg-accent-soft lg:hover:bg-accent-soft',
        )}
      >
        <UserAvatar person={leave.employee} className="mt-0.5" />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate text-sm font-medium">{fullName(leave.employee)}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(leave.createdAt)}</span>
          </span>
          <span className="block truncate text-small">{leave.leaveTypeName + ' · ' + leave.days + (leave.days === 1 ? ' day' : ' days')}</span>
          <span className="block text-small text-muted-foreground">{dates}</span>
          {leave.isExcess ? (
            <Badge variant="warning" className="mt-1">
              Above the balance
            </Badge>
          ) : null}
        </span>
        <ChevronRightIcon className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 lg:hidden" aria-hidden="true" />
      </button>
    </li>
  )
}

export function LeaveInbox({ ownEmployeeId, search = '', onSearchChange, searchResetCount = 0, onClearSearch }) {
  const [selectedId, setSelectedId] = useState(null)
  const [justDecided, setJustDecided] = useState(false)
  // The oldest pending requests first (up to 100; the rest follow as these are decided).
  // An empty search keeps the exact shared INBOX_QUERY key.
  const query = search ? { ...INBOX_QUERY, search: search } : INBOX_QUERY
  const leaves = useListLeavesQuery(query)

  function changeSearch(value) {
    setSelectedId(null)
    setJustDecided(false)
    onSearchChange(value)
  }

  function clearSearch() {
    setSelectedId(null)
    setJustDecided(false)
    onClearSearch()
  }

  let content
  if (leaves.isLoading) {
    content = (
      <Card>
        <LoadingRows />
      </Card>
    )
  } else if (leaves.isError) {
    content = (
      <Card>
        <ErrorState error={leaves.error} onRetry={leaves.refetch} />
      </Card>
    )
  } else {
    const items = leavesToDecide(leaves.data.items, ownEmployeeId)
    if (items.length === 0) {
      content = (
        <Card>
          <EmptyState
            filtered={Boolean(search)}
            title={search ? 'No matching requests' : 'Nothing to decide'}
            text={
              search
                ? 'Try another name or employee ID, or clear the search.'
                : 'New leave requests appear here. Earlier ones are under All requests.'
            }
          />
        </Card>
      )
    } else {
      // Wide screens open the first request. After a decision nothing is open until one is
      // chosen, so a quick second click on Approve can never reach the next request.
      const chosen = items.find((leave) => leave.id === selectedId) || null
      let shown = chosen
      if (!chosen && !justDecided) {
        shown = items[0]
      }

      function handleDecided() {
        setSelectedId(null)
        setJustDecided(true)
      }

      content = (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
          <Card className={cn('min-w-0 overflow-hidden', chosen && 'hidden lg:block')}>
            {/* The count of waiting requests, as a small petrol badge with a label. */}
            <p className="flex items-center gap-2 border-b px-4 py-3 text-small text-muted-foreground">
              <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent-soft-foreground tabular-nums">{items.length}</span>
              {items.length === 1 ? 'request waits for a decision' : 'requests wait for a decision'}
            </p>
            <ul className="divide-y lg:max-h-[calc(100svh-18rem)] lg:overflow-y-auto">
              {items.map((leave) => (
                <InboxRow key={leave.id} leave={leave} isSelected={shown !== null && leave.id === shown.id} onSelect={() => setSelectedId(leave.id)} />
              ))}
            </ul>
          </Card>

          <div className={cn('min-w-0 lg:block', !chosen && 'hidden')}>
            <Button variant="ghost" size="sm" className="mb-2 -ml-2 text-muted-foreground lg:hidden" onClick={() => setSelectedId(null)}>
              <ArrowLeftIcon aria-hidden="true" />
              All waiting requests
            </Button>
            {/* While the list refreshes after a decision, the old request cannot be pressed again. */}
            <Card className={cn('overflow-hidden', leaves.isFetching && 'pointer-events-none opacity-60')} aria-busy={leaves.isFetching}>
              {shown ? (
                <LeaveDetails key={shown.id} leave={shown} canReview canCancel={false} inDialog={false} onClose={handleDecided} />
              ) : (
                <EmptyState title="Choose the next request" text="Open a request from the list to review it." />
              )}
            </Card>
          </div>
        </div>
      )
    }
  }

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden">
        <ListToolbar showClear={Boolean(search)} onClear={clearSearch}>
          <SearchBox
            key={searchResetCount}
            value={search}
            onChange={changeSearch}
            placeholder="Search name or ID"
            label="Search employees"
          />
        </ListToolbar>
      </Card>
      {content}
    </div>
  )
}
