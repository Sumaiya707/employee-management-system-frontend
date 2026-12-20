// Status pieces shared by the employee and HR report pages:
//   StatusBadge     "Under Review" (or "Under Review · Started 3 days ago" with withTime)
//   PriorityBadge   "High priority" (HR pages only)
//   ReportProgress  Submitted → Under Review → Resolved, with the stored times
//   CategoryIcon    the icon of a report category
// The colours come from reportOptions.js (STATUS_STYLES and PRIORITY_STYLES).
import { CheckIcon, CircleHelpIcon, HardHatIcon, ScaleIcon, ShieldAlertIcon, UserXIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { formatDateTime } from '@/lib/format'
import { timeAgo } from '@/lib/relativeTime'
import { cn } from '@/lib/utils'
import { PRIORITY_STYLES, STATUS_STYLES, priorityLabel, statusLabel, statusWithTime } from './reportOptions'

// The icon of each report category
const CATEGORY_ICONS = {
  harassment: UserXIcon,
  discrimination: ScaleIcon,
  violence: ShieldAlertIcon,
  workplace_safety: HardHatIcon,
  other: CircleHelpIcon,
}

export function CategoryIcon({ category, className }) {
  const Icon = CATEGORY_ICONS[category] || CircleHelpIcon
  return <Icon className={className} aria-hidden="true" />
}

// The current status in its colour. withTime adds when it started.
export function StatusBadge({ report, withTime = false }) {
  let text = statusLabel(report.status)
  if (withTime) {
    text = statusWithTime(report)
  }
  return (
    <Badge dot className={STATUS_STYLES[report.status].badge}>
      {text}
    </Badge>
  )
}

// HR's priority in its colour: Urgent red, High orange, Medium yellow.
export function PriorityBadge({ priority }) {
  return (
    <Badge dot className={PRIORITY_STYLES[priority].badge}>
      {priorityLabel(priority)} priority
    </Badge>
  )
}

// Which stage the report is in: 0 = Submitted, 1 = Under Review, 2 = Resolved
function currentStage(status) {
  if (status === 'resolved') {
    return 2
  }
  if (status === 'under_review') {
    return 1
  }
  return 0
}

// The three stages, top to bottom.
// Completed stages: green with a tick. The current stage: the status colour.
// Upcoming stages: grey, with what the report is waiting for.
export function ReportProgress({ report }) {
  const stages = [
    { label: 'Submitted', time: report.submittedAt, waiting: '' },
    { label: 'Under Review', time: report.reviewStartedAt, waiting: 'Waiting for HR to start the review' },
    { label: 'Resolved', time: report.resolvedAt, waiting: 'Not resolved yet' },
  ]
  const current = currentStage(report.status)
  const isResolved = report.status === 'resolved'

  return (
    <ol aria-label="Report progress" className="flex flex-col">
      {stages.map((stage, index) => {
        // Every stage before the current one is completed.
        // Resolved is the last stage, so once reached it is completed too.
        const isDone = index < current || (index === current && isResolved)
        const isCurrent = index === current && !isDone
        const isLast = index === stages.length - 1

        let stateText = 'upcoming'
        if (isDone) {
          stateText = 'completed'
        } else if (isCurrent) {
          stateText = 'current stage'
        }

        let circleClass = 'border-border bg-card'
        if (isDone) {
          circleClass = 'border-success bg-success text-card'
        } else if (isCurrent) {
          circleClass = 'border-current ' + STATUS_STYLES[report.status].badge
        }

        let detail = stage.waiting
        if (stage.time) {
          detail = formatDateTime(stage.time) + ' · ' + timeAgo(stage.time)
        }

        return (
          <li key={stage.label} className="relative flex gap-3 pb-5 last:pb-0">
            {/* The line down to the next stage: green once this stage is completed */}
            {!isLast ? <span aria-hidden="true" className={cn('absolute top-7 bottom-1 left-[11px] w-0.5 rounded-full', isDone ? 'bg-success/50' : 'bg-border')} /> : null}

            <span aria-hidden="true" className={cn('flex size-6 shrink-0 items-center justify-center rounded-full border-2', circleClass)}>
              {isDone ? <CheckIcon className="size-3.5" strokeWidth={3} /> : null}
              {isCurrent ? <span className={cn('size-2 rounded-full', STATUS_STYLES[report.status].dot)} /> : null}
            </span>

            <div className="min-w-0 pt-0.5">
              <p className={cn('text-sm leading-5', isDone || isCurrent ? 'font-medium text-foreground' : 'text-muted-foreground')}>
                {stage.label}
                <span className="sr-only"> ({stateText})</span>
                {isCurrent ? <span className="ml-2 text-xs font-normal text-muted-foreground">Current</span> : null}
              </p>
              {detail ? <p className="mt-0.5 text-xs text-muted-foreground">{detail}</p> : null}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
