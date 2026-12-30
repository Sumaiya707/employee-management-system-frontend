// Main purpose: Display the logged-in employee's own leave requests as a simple list.
// The own leave requests as a simple list (My Leave).
import { BanIcon, CheckIcon, ChevronRightIcon, Clock3Icon, XIcon } from 'lucide-react'
import { LeaveStatusBadge } from '@/components/StatusBadges'
import { Button } from '@/components/ui/button'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'

// What each status means for the employee.
const STATUS_INFO = {
  pending: { icon: Clock3Icon, colors: 'bg-warning-soft text-warning', text: 'Waiting for a decision' },
  approved: { icon: CheckIcon, colors: 'bg-success-soft text-success', text: 'Your leave is confirmed' },
  rejected: { icon: XIcon, colors: 'bg-danger-soft text-danger', text: 'Your request was not accepted' },
  cancelled: { icon: BanIcon, colors: 'bg-muted text-muted-foreground', text: 'You cancelled this request' },
}

// One request. Clicking the row or its button opens the details.
function LeaveItem({ leave, onOpen }) {
  const info = STATUS_INFO[leave.status]
  const Icon = info.icon
  let dates = formatDate(leave.startDate)
  if (leave.endDate !== leave.startDate) {
    dates = dates + ' – ' + formatDate(leave.endDate)
  }

  return (
    <li className="flex cursor-pointer flex-col gap-3 px-5 py-4 hover:bg-muted/40 sm:flex-row sm:items-center sm:gap-4" onClick={onOpen}>
      <div className="flex min-w-0 flex-1 gap-4">
        <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-full', info.colors)}>
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold">{leave.leaveTypeName}</p>
          <p className="mt-0.5 text-sm">
            {dates} <span className="text-muted-foreground">· {leave.days === 1 ? '1 day' : leave.days + ' days'}</span>
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">Submitted {formatDate(leave.createdAt)}</p>
        </div>
      </div>
      {/* Phones: the status and the button go under the dates (pl-13 lines up with the text). */}
      <div className="flex items-center justify-between gap-4 pl-13 sm:pl-0">
        <div className="sm:w-48">
          <LeaveStatusBadge status={leave.status} />
          <p className="mt-1 text-xs text-muted-foreground">{info.text}</p>
        </div>
        <Button
          variant="row"
          size="icon-sm"
          className="px-0"
          onClick={(event) => {
            // Stop the click from also reaching the row.
            event.stopPropagation()
            onOpen()
          }}
          aria-label={'View details of ' + leave.leaveTypeName + ', ' + dates}
          title="View details"
        >
          <ChevronRightIcon aria-hidden="true" />
        </Button>
      </div>
    </li>
  )
}

// Renders the list header and one row for each leave request.
export function MyLeaveList({ leaves, onOpen }) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-border bg-muted px-5 py-2.5 text-xs font-bold tracking-[0.06em] text-foreground uppercase">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <span className="w-9 shrink-0" aria-hidden="true" />
          <span>Leave</span>
        </div>
        <div className="flex shrink-0 items-center gap-4">
          <span className="sm:w-48">Status</span>
          <span className="text-right">Action</span>
        </div>
      </div>
      <ul className="divide-y">
        {leaves.map((leave) => (
          <LeaveItem key={leave.id} leave={leave} onOpen={() => onOpen(leave.id)} />
        ))}
      </ul>
    </div>
  )
}
