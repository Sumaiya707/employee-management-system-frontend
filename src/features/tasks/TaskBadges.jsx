// Labels and badges for tasks: the status, the priority and the deadline.
import { AlarmClockIcon, CalendarXIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/format'
import { TASK_PRIORITY_LABELS, TASK_STATUS_LABELS } from './taskLabels'

// Colours: accent = work is going on, warning = someone has to act, success = done.
const STATUS_VARIANTS = {
  assigned: 'neutral',
  in_progress: 'accent',
  submitted: 'warning',
  completed: 'success',
  returned: 'danger',
  cancelled: 'neutral',
}

const PRIORITY_VARIANTS = {
  low: 'neutral',
  medium: 'accent',
  high: 'warning',
  urgent: 'danger',
}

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

// A thin progress bar with the percentage.
export function ProgressBar({ value }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label="Progress">
        <div className="h-full rounded-full bg-accent" style={{ width: value + '%' }} />
      </div>
      <span className="w-9 text-right text-xs tabular-nums text-muted-foreground">{value}%</span>
    </div>
  )
}
