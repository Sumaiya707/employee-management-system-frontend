// Status pieces shared by the employee and HR report pages:
//   StatusBadge     "Under Review · Started 3 days ago"
//   StatusTimeline  status history with dates (Submitted, Review started, Resolved)
import { CheckIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { formatDateTime } from '@/lib/format'
import { timeAgo } from '@/lib/relativeTime'
import { cn } from '@/lib/utils'
import { statusBadgeVariant, statusWithTime } from './reportOptions'

// Show the current status with its relative time
export function StatusBadge({ report }) {
  return <Badge variant={statusBadgeVariant(report.status)} dot>{statusWithTime(report)}</Badge>
}

// Display status history using the stored timestamps
export function StatusTimeline({ report }) {
  const steps = [
    { label: 'Submitted (New)', time: report.submittedAt },
    { label: 'Review started (Under Review)', time: report.reviewStartedAt },
    { label: 'Resolved', time: report.resolvedAt },
  ]

  return (
    <ol className="flex flex-col gap-4">
      {steps.map((step) => {
        // A step is done when its time has been stored
        const isDone = Boolean(step.time)
        return (
          <li key={step.label} className="flex items-start gap-3">
            <span
              className={cn(
                'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border',
                isDone ? 'border-accent bg-accent text-accent-foreground' : 'border-border bg-card',
              )}
              aria-hidden="true"
            >
              {isDone ? <CheckIcon className="size-3" /> : null}
            </span>
            <span className="flex flex-col">
              <span className={cn('text-sm', isDone ? 'font-medium text-foreground' : 'text-muted-foreground')}>{step.label}</span>
              <span className="text-xs text-muted-foreground">{isDone ? formatDateTime(step.time) + ' · ' + timeAgo(step.time) : 'Not yet'}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}
