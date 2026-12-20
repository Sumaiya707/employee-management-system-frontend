import { Badge } from '@/components/ui/badge'
import { DAY_STATUS_LABELS, EMPLOYMENT_STATUS_LABELS, LEAVE_STATUS_LABELS, labelFor } from '@/lib/format'

export function ActiveBadge({ isActive, activeText = 'Active', inactiveText = 'Inactive' }) {
  return (
    <Badge variant={isActive ? 'success' : 'neutral'} dot>
      {isActive ? activeText : inactiveText}
    </Badge>
  )
}

const EMPLOYMENT_VARIANTS = { active: 'success', on_leave: 'warning', resigned: 'neutral', terminated: 'danger' }

export function EmploymentStatusBadge({ status }) {
  return <Badge variant={EMPLOYMENT_VARIANTS[status] || 'neutral'} dot>{labelFor(EMPLOYMENT_STATUS_LABELS, status)}</Badge>
}

const LEAVE_VARIANTS = { pending: 'warning', approved: 'success', rejected: 'danger', cancelled: 'neutral' }

// Leave status badges are a little deeper than the other badges: a stronger tint
// of the status colour and a thin outline in the same colour. The colours come
// from the theme (amber, green, red, grey), so light and dark mode both work.
// Dark mode: a stronger outline instead of a stronger fill (a stronger fill would
// make the light text harder to read), and a brighter grey text for Cancelled.
const LEAVE_COLOURS = {
  pending: 'bg-warning/12 ring-1 ring-warning/30 ring-inset dark:bg-warning/18 dark:ring-warning/50',
  approved: 'bg-success/12 ring-1 ring-success/30 ring-inset dark:bg-success/18 dark:ring-success/50',
  rejected: 'bg-danger/12 ring-1 ring-danger/30 ring-inset dark:bg-danger/18 dark:ring-danger/50',
  cancelled: 'bg-foreground/7 ring-1 ring-border ring-inset dark:bg-foreground/10 dark:text-foreground/80 dark:ring-foreground/25',
}

export function LeaveStatusBadge({ status }) {
  return (
    <Badge variant={LEAVE_VARIANTS[status] || 'neutral'} className={LEAVE_COLOURS[status]} dot>
      {labelFor(LEAVE_STATUS_LABELS, status)}
    </Badge>
  )
}

// Where one attendance record stands:
//   Incomplete  never clocked out, and clocking out is no longer possible
//   Clocked in  clocked in, clocking out is still possible
//   Completed   clocked out
export function AttendanceStatusBadge({ record }) {
  let variant = 'neutral'
  let text = 'Completed'
  if (record.isIncomplete) {
    variant = 'danger'
    text = 'Incomplete'
  } else if (record.isOpen) {
    variant = 'accent'
    text = 'Clocked in'
  }
  return (
    <Badge variant={variant} dot>
      {text}
    </Badge>
  )
}

const DAY_STATUS_VARIANTS = {
  present: 'success',
  late: 'warning',
  clocked_in: 'accent',
  incomplete: 'danger',
  on_leave: 'accent',
  holiday: 'neutral',
  not_scheduled: 'neutral',
  absent: 'danger',
  not_clocked_in: 'neutral',
}

// Present, Late, Absent, On leave ... (one of DAY_STATUS_LABELS in lib/format.js).
export function DayStatusBadge({ status }) {
  return <Badge variant={DAY_STATUS_VARIANTS[status] || 'neutral'} dot>{labelFor(DAY_STATUS_LABELS, status)}</Badge>
}
