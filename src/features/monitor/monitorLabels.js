// Plain-language labels for AI Monitor. The backend sends short codes
// (rule, status, outcome, action); these turn them into words for the page.
import { formatMonth } from '@/lib/format'

// The status of a whole case, with its badge colour.
export const CASE_STATUS = {
  open: { label: 'Open', variant: 'danger' },
  in_progress: { label: 'In progress', variant: 'warning' },
  resolved: { label: 'Resolved', variant: 'success' },
  expired: { label: 'Expired', variant: 'neutral' },
  no_longer_applies: { label: 'No longer applies', variant: 'neutral' },
}

// The state of one affected day or record inside a case.
export const ITEM_STATE = {
  open: { label: 'Needs action', variant: 'danger' },
  waiting: { label: 'Waiting', variant: 'warning' },
  resolved: { label: 'Resolved', variant: 'success' },
  expired: { label: 'Expired', variant: 'neutral' },
  no_longer_applies: { label: 'No longer applies', variant: 'neutral' },
}

// Why a day or record changed state (set by PeopleDesk's own checks).
export const OUTCOME_LABELS = {
  attendance_corrected: 'Attendance was corrected',
  correction_applied: 'HR applied the correction',
  correction_pending: 'A correction request is waiting for HR',
  correction_rejected: 'The correction request was rejected',
  leave_approved: 'Leave was approved',
  leave_pending: 'A leave request is waiting for a decision',
  leave_rejected: 'The leave request was rejected',
  request_cancelled: 'The request was cancelled',
  request_missing: 'The request no longer exists',
  record_removed: 'The record was removed',
  no_longer_planned: 'The day is no longer a planned working day',
  too_old_to_correct: 'Too old to correct',
  employee_left: 'The employee has left',
  details_added: 'The details were added',
  no_longer_required: 'No longer required',
  payroll_approved: 'Payroll was approved',
  payroll_returned: 'Payroll was returned for changes',
  payroll_back_in_draft: 'Payroll went back to draft',
  payroll_missing: 'The payroll no longer exists',
  roster_updated: 'The roster was updated',
  check_switched_off: 'This check is switched off',
}

// The actions AI Monitor offers (one button each). An action that is not in
// this list is never shown, even if the backend names it. (The backend has no
// contact-details / profile action: it is not approved.)
export const ACTION_LABELS = {
  attendance_correction: 'Request an attendance correction',
  leave_request: 'Request leave for this day',
  contact_hr: 'Talk to HR',
  review_correction: 'Decide the correction request',
  review_leave: 'Decide the leave request',
  open_employee_record: 'Open the employee record',
  open_roster: 'Open the roster',
  open_payroll: 'Open the payroll',
}

// Actions that are about ONE day (the user picks which open day).
export const DAY_ACTIONS = ['attendance_correction', 'leave_request', 'contact_hr']

// Choices inside prepared forms.
export const CHOICE_LABELS = {
  apply: 'Apply the correction',
  reject: 'Reject',
  approved: 'Approve',
  rejected: 'Reject',
  paid_leave: 'Take from another paid leave type',
  unpaid: 'Unpaid leave',
  received: 'Received',
  not_applicable: 'Not applicable',
}

// Case history events.
export const HISTORY_LABELS = {
  detected: 'Problem found',
  evidence_added: 'New evidence added',
  item_changed: 'Status of a day or record changed',
  status_changed: 'Case status changed',
}

// Turns an unknown code into readable words ("some_code" -> "Some code").
export function readable(code) {
  if (!code) {
    return ''
  }
  const text = String(code).replace(/_/g, ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function labelOf(labels, code) {
  return labels[code] || readable(code)
}

// ---------- small helpers for the case list ----------

// How many closed cases to show under "Recently resolved".
const RESOLVED_SHOWN = 15

// Splits the cases into the three groups.
export function groupCases(activeCases, closedCases) {
  const needsYou = []
  const waiting = []
  for (const item of activeCases) {
    if (item.canAct && item.status === 'open') {
      needsYou.push(item)
    } else {
      waiting.push(item)
    }
  }
  // Newest closed first.
  const resolved = closedCases.slice().sort(function (a, b) {
    return new Date(b.closedAt || 0) - new Date(a.closedAt || 0)
  })
  return { needsYou: needsYou, waiting: waiting, resolved: resolved.slice(0, RESOLVED_SHOWN) }
}

// Who the case is about, in a few words.
export function caseSubject(item) {
  if (item.isMine) {
    return 'You'
  }
  if (item.employee) {
    return item.employee.name
  }
  if (item.details && item.details.month) {
    return 'Payroll ' + formatMonth(item.details.month)
  }
  return 'PeopleDesk'
}

// True for H1/H2 cases while their review thresholds are internal monitoring
// triggers, not approved company policy.
export function isUnapprovedReviewCase(item) {
  return Boolean(item && item.reviewAgeing && item.reviewAgeing.thresholdsApproved === false)
}

// The short badge wording. Unapproved review cases get neutral wording; the
// stored severity stays unchanged for sorting and permissions.
export function urgencyLabel(item) {
  if (isUnapprovedReviewCase(item)) {
    return 'For review'
  }
  return item && item.severity === 'attention' ? 'Needs attention' : null
}
