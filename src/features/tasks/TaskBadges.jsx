// Main purpose: Renders task status, priority, due date and stage meter badges.
// Labels and badges for tasks: the status, the priority, the deadline and the stage meter.
import { AlarmClockIcon, CalendarXIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { TASK_PRIORITY_LABELS, TASK_STAGES, TASK_STATUS_LABELS } from './taskLabels'

// Colours: accent = work is going on, warning = someone has to act, success = done.
const STATUS_VARIANTS = {
  assigned: 'neutral',
  pending: 'neutral',
  ongoing: 'accent',
  in_review: 'warning',
  completed: 'success',
  cancelled: 'neutral',
}

const PRIORITY_VARIANTS = {
  low: 'neutral',
  medium: 'accent',
  high: 'warning',
  urgent: 'danger',
}

// Shows the status name with its colour.
export function TaskStatusBadge({ status }) {
  return (
    <Badge variant={STATUS_VARIANTS[status] || 'neutral'} dot>
      {TASK_STATUS_LABELS[status] || status}
    </Badge>
  )
}

// short: only "High" (in the task list, under the column "Priority").
export function TaskPriorityBadge({ priority, short = false }) {
  const label = TASK_PRIORITY_LABELS[priority] || priority
  return <Badge variant={PRIORITY_VARIANTS[priority] || 'neutral'}>{short ? label : label + ' priority'}</Badge>
}

// The due date, in red when overdue and in amber when due today or tomorrow.
export function DueDateText({ task }) {
  if (task.isOverdue) {
    return (
      <span className="inline-flex items-center gap-1 font-medium text-danger">
        <CalendarXIcon className="size-3.5" aria-hidden="true" />
        Overdue · due {formatDate(task.dueDate)}
      </span>
    )
  }
  if (task.isDueSoon) {
    return (
      <span className="inline-flex items-center gap-1 font-medium text-warning">
        <AlarmClockIcon className="size-3.5" aria-hidden="true" />
        Due soon · {formatDate(task.dueDate)}
      </span>
    )
  }
  return <span>Due {formatDate(task.dueDate)}</span>
}

// How far the task is: one segment per stage after Assigned (Pending, Ongoing,
// In Review, Completed), filled up to the current stage, and "2/4" (the stage
// name itself is in the status badge next to it). Green when completed, amber
// while in review, empty when cancelled.
//   bold   stronger numbers (in the task list)
export function StageMeter({ task, bold = false }) {
  const steps = TASK_STAGES.length - 1
  const done = task.status === 'cancelled' ? 0 : Math.max(TASK_STAGES.indexOf(task.status), 0)
  let color = 'bg-accent'
  if (task.status === 'completed') {
    color = 'bg-success'
  } else if (task.status === 'in_review') {
    color = 'bg-chart-3 dark:bg-warning'
  }
  const label = TASK_STATUS_LABELS[task.status] || task.status
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex min-w-16 flex-1 gap-0.5" role="meter" aria-label="Stage" aria-valuemin={0} aria-valuemax={steps} aria-valuenow={done} aria-valuetext={label}>
        {Array.from({ length: steps }, (_, index) => (
          <span key={index} className={cn('h-1.5 flex-1 rounded-full', index < done ? color : 'bg-muted')} />
        ))}
      </span>
      <span className={cn('w-7 text-right text-xs tabular-nums', bold ? 'font-semibold text-foreground/80' : 'text-muted-foreground')} aria-hidden="true">
        {done}/{steps}
      </span>
    </span>
  )
}
