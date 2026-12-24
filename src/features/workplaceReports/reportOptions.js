// Fixed choices and labels for workplace reports, shared by all report pages.
// The values match the backend exactly (models/WorkplaceReport.js).
import { formatDate, formatDateTime } from '@/lib/format'
import { timeAgo } from '@/lib/relativeTime'

export const CATEGORIES = [
  { value: 'harassment', label: 'Harassment' },
  { value: 'discrimination', label: 'Discrimination' },
  { value: 'violence', label: 'Violence' },
  { value: 'workplace_safety', label: 'Workplace Safety' },
  { value: 'other', label: 'Other Workplace Concern' },
]

export const STATUSES = [
  { value: 'new', label: 'New' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'resolved', label: 'Resolved' },
]

// Priority is shown only on HR pages
export const PRIORITIES = [
  { value: 'urgent', label: 'Urgent' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
]

// Attachment rules, the same as the backend checks
export const MAX_FILES = 5
export const MAX_FILE_BYTES = 10 * 1024 * 1024
export const DOCX_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
export const ALLOWED_FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', DOCX_TYPE]
// File types offered by the file picker
export const FILE_ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,.docx'

// The exact warning shown when Immediate Danger is Yes
export const DANGER_WARNING =
  'Immediate Danger: Do not wait for this report to be reviewed. If anyone is in immediate danger, seek immediate assistance from the appropriate emergency services or responsible authority.'

// Find the display label of a stored value
function findLabel(options, value) {
  for (const option of options) {
    if (option.value === value) {
      return option.label
    }
  }
  return value
}

export function categoryLabel(value) {
  return findLabel(CATEGORIES, value)
}

export function statusLabel(value) {
  return findLabel(STATUSES, value)
}

export function priorityLabel(value) {
  return findLabel(PRIORITIES, value)
}

// The day the report was submitted, in the viewer's own time zone: "12 Dec 2026"
export function submittedDay(report) {
  return new Date(report.submittedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

// Build a report title from category and date
export function reportTitle(report) {
  return categoryLabel(report.category) + ' report · ' + submittedDay(report)
}

// The heading of a report: "Harassment report"
export function reportHeading(report) {
  return categoryLabel(report.category) + ' report'
}

// A short reference to the report: the last 6 characters of its id, e.g. "3F9A2C".
// Only for reading out or comparing; there is no separate report number.
export function reportReference(report) {
  return report.id.slice(-6).toUpperCase()
}

// "Submitted 12 Dec 2026, 14:30"
export function submittedText(report) {
  return 'Submitted ' + formatDateTime(report.submittedAt)
}

// Colours used for status and priority on every report page, in both themes.
//   New: neutral · Under Review: warm gold · Resolved: forest green
//   Urgent: oxblood · High: warm gold · Medium: neutral
// badge = the badge colours; dot = a small solid marker of the same colour.
export const STATUS_STYLES = {
  new: { badge: 'bg-info-soft text-info', dot: 'bg-info' },
  under_review: { badge: 'bg-highlight-soft text-highlight-foreground dark:bg-violet-400/15 dark:text-violet-300', dot: 'bg-highlight dark:bg-violet-400' },
  resolved: { badge: 'bg-success-soft text-success', dot: 'bg-success' },
}

export const PRIORITY_STYLES = {
  urgent: { badge: 'bg-danger-soft text-danger', dot: 'bg-danger' },
  high: { badge: 'bg-warning-soft text-warning dark:bg-orange-400/15 dark:text-orange-300', dot: 'bg-chart-3 dark:bg-orange-400' },
  medium: { badge: 'bg-info-soft text-info dark:bg-yellow-300/15 dark:text-yellow-200', dot: 'bg-info dark:bg-yellow-300' },
}

// Show status with its relative time
// Examples: "New · 2 months ago", "Under Review · Started 3 days ago"
export function statusWithTime(report) {
  if (report.status === 'resolved') {
    return 'Resolved · Resolved ' + timeAgo(report.resolvedAt)
  }
  if (report.status === 'under_review') {
    return 'Under Review · Started ' + timeAgo(report.reviewStartedAt)
  }
  return 'New · ' + timeAgo(report.submittedAt)
}

// Describe when the incident happened
export function incidentWhenText(report) {
  let text = report.incidentPeriod
  if (report.incidentDate) {
    text = formatDate(report.incidentDate)
  }
  if (report.incidentTime) {
    text = text + ' at ' + report.incidentTime
  }
  return text
}

// Check a chosen file against the attachment rules
// Returns a problem message, or null when the file is fine.
export function fileProblem(file) {
  if (!ALLOWED_FILE_TYPES.includes(file.type)) {
    return file.name + ': please choose a PDF, JPG, PNG, WebP or DOCX file.'
  }
  if (file.size > MAX_FILE_BYTES) {
    return file.name + ': a file must be at most 10 MB.'
  }
  return null
}
