// Display helpers. Labels match the backend's allowed values exactly.

export const EMPLOYMENT_TYPE_LABELS = {
  full_time: 'Full-time',
  part_time: 'Part-time',
  contract: 'Contract',
  intern: 'Intern',
}

// Labels for every status badge. "On leave" is never chosen by hand: the backend
// shows it automatically (currentStatus) while an approved leave covers today.
export const EMPLOYMENT_STATUS_LABELS = {
  active: 'Active',
  on_leave: 'On leave',
  resigned: 'Resigned',
  terminated: 'Terminated',
}

// The three statuses HR or Super Admin can choose in a form (dropdowns and filters).
// Resigned and Terminated block login; Active allows it.
export const STATUS_CHOICE_LABELS = {
  active: 'Active',
  resigned: 'Resigned',
  terminated: 'Terminated',
}

export const GENDER_LABELS = {
  male: 'Male',
  female: 'Female',
  other: 'Other',
}

// Religion of an employee (backend: models/Employee.js RELIGIONS). Used only for
// religion-specific holidays. Shown on one employee's details, never in lists.
export const RELIGION_LABELS = {
  muslim: 'Muslim',
  hindu: 'Hindu',
  buddhist: 'Buddhist',
  christian: 'Christian',
  other: 'Other',
  prefer_not_to_disclose: 'Prefer not to disclose',
}

// The allowance rules of a leave type (backend: models/LeaveType.js).
export const ALLOWANCE_RULE_LABELS = {
  per_year: 'Per year',
  once_per_employment: 'Once per employment',
  no_limit: 'No fixed limit',
}

// The allowance of a leave type as text, e.g. "14 days per year",
// "120 days once per employment" or "No fixed limit".
export function allowanceText(leaveType) {
  if (leaveType.allowanceRule === 'no_limit') {
    return 'No fixed limit'
  }
  let dayWord = ' days'
  if (leaveType.allowanceDays === 1) {
    dayWord = ' day'
  }
  if (leaveType.allowanceRule === 'per_year') {
    return leaveType.allowanceDays + dayWord + ' per year'
  }
  return leaveType.allowanceDays + dayWord + ' once per employment'
}

// One leave balance row (from GET /api/leaves/balances) as a short sentence, e.g.
// "3 of 10 working days available (5 used, 2 pending)",
// "1 working day(s) over the allowance of 10 (5 used, 6 pending)" or
// "No fixed limit (4 used, 0 pending)".
export function balanceText(row) {
  const usedText = ' (' + row.approvedDays + ' used, ' + row.pendingDays + ' pending)'
  if (row.remainingDays === null) {
    return 'No fixed limit' + usedText
  }
  if (row.remainingDays < 0) {
    // -1 becomes 1: "1 working day(s) over the allowance"
    const overDays = 0 - row.remainingDays
    return overDays + ' working day(s) over the allowance of ' + row.allowanceDays + usedText
  }
  return row.remainingDays + ' of ' + row.allowanceDays + ' working days available' + usedText
}

// "Paid" or "Unpaid". isPaid is null for old leave requests without a leave type.
export function paidText(isPaid) {
  if (isPaid === true) {
    return 'Paid'
  }
  if (isPaid === false) {
    return 'Unpaid'
  }
  return ''
}

// Holiday information (backend: models/WorkCalendar.js). The page shows these
// labels instead of the stored values.
// category: what kind of holiday it is (a label only).
export const HOLIDAY_CATEGORY_LABELS = {
  national: 'National',
  religious: 'Religious',
  company: 'Company',
}

// appliesTo: who gets the day off.
export const HOLIDAY_APPLIES_TO_LABELS = {
  everyone: 'Everyone',
  muslim: 'Muslim employees',
  hindu: 'Hindu employees',
  buddhist: 'Buddhist employees',
  christian: 'Christian employees',
}

// dateRule: how the date is decided. Nothing is calculated: the date is always entered by hand.
export const HOLIDAY_DATE_RULE_LABELS = {
  fixed: 'Fixed date',
  islamic_moon_sighting: 'Islamic moon sighting',
  hindu_lunar_calendar: 'Hindu lunar calendar',
  buddhist_lunar_calendar: 'Buddhist lunar calendar',
  easter_calculation: 'Easter calculation',
  manually_announced: 'Manually announced',
}

// dateStatus: is this year's date final, or still waiting for an announcement?
export const HOLIDAY_DATE_STATUS_LABELS = {
  confirmed: 'Confirmed',
  tentative: 'Tentative',
}

export const LEAVE_STATUS_LABELS = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
}

// Attendance statuses of one day (backend: services/attendance.service.js).
//   present / late      the clock-in was on time / after the shift start + grace period
//   clocked_in          clocked in, clock-out still possible
//   incomplete          never clocked out, clock-out no longer possible (HR corrects it)
//   on_leave, holiday   no clock-in on a day of approved leave / a holiday
//   not_scheduled       no clock-in, and no shift planned that day
//   absent              no clock-in on a PAST planned working day
//   not_clocked_in      no clock-in yet TODAY on a planned working day
export const DAY_STATUS_LABELS = {
  present: 'Present',
  late: 'Late',
  clocked_in: 'Clocked in',
  incomplete: 'Incomplete',
  on_leave: 'On leave',
  holiday: 'Holiday',
  not_scheduled: 'Not scheduled',
  absent: 'Absent',
  not_clocked_in: 'Not clocked in yet',
}

// Short weekday names; the position is the day number the backend uses (0 = Sunday).
export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

// A shift's working days as text, e.g. [0, 1, 2] -> "Sun, Mon, Tue".
export function workingDaysText(days) {
  if (!days || days.length === 0) {
    return '—'
  }
  const names = []
  for (const day of days) {
    names.push(WEEKDAY_SHORT[day])
  }
  return names.join(', ')
}

// A shift's times as text: "09:00 – 17:00", or "... (overnight)" when the end is earlier than the start
// when the shift ends the next morning.
export function shiftTimeText(shift) {
  if (!shift) {
    return '—'
  }
  let text = shift.startTime + ' – ' + shift.endTime
  if (shift.isOvernight) {
    text = text + ' (overnight)'
  }
  return text
}

export function labelFor(labels, value) {
  if (value === null || value === undefined || value === '') {
    return '—'
  }
  return labels[value] || value
}

export function fullName(person) {
  if (!person) {
    return ''
  }
  return [person.firstName, person.lastName].filter(Boolean).join(' ')
}

// An employee's department or designation ({ id, name, isActive } or null) as text.
// null gives '' (shown as "—" by DetailList).
export function assignmentName(item) {
  if (!item) {
    return ''
  }
  if (!item.isActive) {
    return item.name + ' (inactive)'
  }
  return item.name
}

// A designation together with its department, e.g. "Production — Executive".
// The same designation name can exist in several departments, so lists that show
// people or designations of different departments together use this label.
// A company-level designation (no department) shows "Company — Chief Executive Officer".
// Only built for display: the stored designation name stays "Executive".
//   department   { name } or null
//   designation  { name, isActive, isCompanyLevel } or null
export function designationLabel(department, designation) {
  if (!designation) {
    return ''
  }
  let text = designation.name
  if (department) {
    text = department.name + ' — ' + text
  } else if (designation.isCompanyLevel) {
    text = 'Company — ' + text
  }
  if (designation.isActive === false) {
    text = text + ' (inactive)'
  }
  return text
}

export function initials(person) {
  if (!person) {
    return '?'
  }
  const first = (person.firstName || '').charAt(0)
  const last = (person.lastName || '').charAt(0)
  return (first + last).toUpperCase() || '?'
}

// Calendar dates (joining date, date of birth) are stored at midnight UTC, and
// leave/attendance days are "YYYY-MM-DD" text. Format them in UTC so they never
// shift by a day in the viewer's time zone.
export function formatDate(value) {
  if (!value) {
    return '—'
  }
  const text = String(value)
  const date = /^\d{4}-\d{2}-\d{2}$/.test(text) ? new Date(text + 'T00:00:00.000Z') : new Date(text)
  if (isNaN(date.getTime())) {
    return '—'
  }
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
}

// Moments in time (clock-in, last login, activity) in the viewer's time zone.
export function formatDateTime(value) {
  if (!value) {
    return '—'
  }
  const date = new Date(value)
  if (isNaN(date.getTime())) {
    return '—'
  }
  return date.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function formatTime(value) {
  if (!value) {
    return '—'
  }
  const date = new Date(value)
  if (isNaN(date.getTime())) {
    return '—'
  }
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

export function formatMinutes(minutes) {
  if (minutes === null || minutes === undefined) {
    return '—'
  }
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) {
    return rest + ' min'
  }
  return hours + ' h ' + String(rest).padStart(2, '0') + ' min'
}

// "YYYY-MM-DD" for a stored calendar date (for <input type="date">).
export function toDateInput(value) {
  if (!value) {
    return ''
  }
  return String(value).slice(0, 10)
}

// <input type="datetime-local"> value ("YYYY-MM-DDTHH:mm") in the viewer's time zone.
export function toDateTimeInput(value) {
  if (!value) {
    return ''
  }
  const date = new Date(value)
  if (isNaN(date.getTime())) {
    return ''
  }
  const pad = (n) => String(n).padStart(2, '0')
  return (
    date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + 'T' + pad(date.getHours()) + ':' + pad(date.getMinutes())
  )
}

// Number of calendar days from start to end, both included (same rule as the backend).
export function countDays(startDate, endDate) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate || '') || !/^\d{4}-\d{2}-\d{2}$/.test(endDate || '')) {
    return null
  }
  const start = new Date(startDate + 'T00:00:00.000Z').getTime()
  const end = new Date(endDate + 'T00:00:00.000Z').getTime()
  if (isNaN(start) || isNaN(end) || end < start) {
    return null
  }
  return Math.round((end - start) / 86400000) + 1
}

// Number of WORKING days from start to end, both included: weekend days
// (0 = Sunday ... 6 = Saturday) and holiday dates are not counted.
// This is a copy of the backend's countWorkingDays (utils/workDate.js), written the
// same way. The form uses it to show the number while the employee types; the
// backend counts again when the request is sent, and its number is the one saved.
export function countWorkingDays(startDate, endDate, weekendDays, holidayDates) {
  // While a date is still empty, or the last day is before the first day,
  // there is nothing to count yet. (countDays gives null in those cases.)
  if (countDays(startDate, endDate) === null) {
    return null
  }

  // One day in milliseconds (24 hours x 60 minutes x 60 seconds x 1000).
  const DAY_MS = 24 * 60 * 60 * 1000

  // The first and last day in milliseconds at midnight UTC ("Z"), so the
  // browser's time zone can never move a date to the day before or after.
  let current = Date.parse(startDate + 'T00:00:00.000Z')
  const end = Date.parse(endDate + 'T00:00:00.000Z')
  let workingDays = 0

  // Look at every day of the period, one after the other.
  while (current <= end) {
    const day = new Date(current)
    // The weekday number of this day: 0 = Sunday ... 6 = Saturday.
    const weekday = day.getUTCDay()
    // The same day as text, e.g. "2026-12-16" (the first 10 characters of toISOString()).
    const dateText = day.toISOString().slice(0, 10)

    // A day is a "day off" when it is a weekend day OR a holiday.
    let isDayOff = false
    if (weekendDays.includes(weekday)) {
      isDayOff = true
    }
    if (holidayDates.includes(dateText)) {
      isDayOff = true
    }
    // Only days that are not days off are counted.
    if (!isDayOff) {
      workingDays = workingDays + 1
    }

    // Move on to the next day.
    current = current + DAY_MS
  }
  return workingDays
}

// Short text for an activity entry's action key, e.g. "employee.create" → "Employee create".
export function activityLabel(action) {
  if (!action) {
    return ''
  }
  const text = action.replace(/[._]/g, ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

// Why a salary record was added (backend: models/SalaryRecord.js CHANGE_TYPES).
export const SALARY_CHANGE_TYPE_LABELS = {
  initial: 'Initial salary',
  increment: 'Increment',
  promotion: 'Promotion',
  adjustment: 'Adjustment',
  correction: 'Correction',
}

// A whole-Taka amount with thousands separators, e.g. 48000 → "৳48,000".
export function formatTaka(amount) {
  if (amount === null || amount === undefined) {
    return '—'
  }
  return '৳' + Number(amount).toLocaleString('en-US')
}

// A "YYYY-MM" month as text, e.g. "2027-01" → "January 2027".
export function formatMonth(month) {
  if (!month) {
    return '—'
  }
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  const year = month.slice(0, 4)
  const monthNumber = Number(month.slice(5, 7))
  return monthNames[monthNumber - 1] + ' ' + year
}
