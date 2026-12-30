// Main purpose: Show coloured status badges for active, employment, leave, attendance, and day states.
import { Badge } from '@/components/ui/badge'
import { DAY_STATUS_LABELS, EMPLOYMENT_STATUS_LABELS, LEAVE_STATUS_LABELS, labelFor } from '@/lib/format'

// Small pill showing whether a record is active.
export function ActiveBadge({ isActive, activeText = 'Active', inactiveText = 'Inactive' }) {
  return (
    <Badge variant={isActive ? 'success' : 'neutral'} dot>
      {isActive ? activeText : inactiveText}
    </Badge>
  )
}

// Map each employment status to a badge colour.
const EMPLOYMENT_VARIANTS = { active: 'success', on_leave: 'warning', resigned: 'neutral', terminated: 'danger' }

// Employment status badge with a readable label.
export function EmploymentStatusBadge({ status }) {
  return <Badge variant={EMPLOYMENT_VARIANTS[status] || 'neutral'} dot>{labelFor(EMPLOYMENT_STATUS_LABELS, status)}</Badge>
}

// Map each leave status to a badge colour.
const LEAVE_VARIANTS = { pending: 'warning', approved: 'success', rejected: 'danger', cancelled: 'neutral' }

// Leave statuses use the same restrained pill language as other badges:
// warm amber for pending, sage green for approved, muted rust for rejected
// and stone for cancelled. Colours come from the theme tokens.
const LEAVE_COLOURS = {
  pending: 'bg-warning-soft/85 ring-warning/25',
  approved: 'bg-success-soft/85 ring-success/25',
  rejected: 'bg-danger-soft/85 ring-danger/25',
  cancelled: 'bg-muted ring-border',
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

// Map each attendance day status to a badge colour.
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
