// Main purpose: Provides time-zone-safe date helpers for calendar pages.

// Date helpers shared by the calendar pages (Holiday Calendar, My Schedule).
//
// A date is plain text "YYYY-MM-DD", the same as the backend sends. To do date
// arithmetic, the text is read as midnight UTC ("Date.UTC" and "getUTC..."), so
// the computer's own time zone can never move a date to the day before or after.
// The company week starts on Monday.

// The column headings, Monday first.
export const COLUMN_HEADINGS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
// Full weekday names. JavaScript numbers the days 0 = Sunday ... 6 = Saturday.
export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// The company's time zone: the dates of shifts, leave and holidays are Bangladesh dates.
export const COMPANY_TIME_ZONE = 'Asia/Dhaka'

// A number as two digits: 5 -> "05".
export function twoDigits(number) {
  if (number < 10) {
    return '0' + number
  }
  return String(number)
}

// Today on this computer: { year, month (0 = January), text: "YYYY-MM-DD" }.
export function getToday() {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  return { year: year, month: month, text: year + '-' + twoDigits(month + 1) + '-' + twoDigits(now.getDate()) }
}

// A moment as "YYYY-MM-DD" in a time zone (left out: the computer's own).
// The parts are read one by one, not from a formatted string, because browsers
// do not agree on how a locale writes a date: en-CA is "2026-12-21" in some and
// "12/21/2026" in others, which made the dates NaN on those devices.
export function dateTextOf(date, timeZone) {
  const options = { year: 'numeric', month: '2-digit', day: '2-digit' }
  if (timeZone) {
    options.timeZone = timeZone
  }
  const parts = {}
  new Intl.DateTimeFormat('en-US', options).formatToParts(date).forEach((part) => {
    parts[part.type] = part.value
  })
  return parts.year + '-' + parts.month + '-' + parts.day
}

// Today's date in Bangladesh as "YYYY-MM-DD", whatever the computer's own time zone.
export function todayInBangladesh() {
  return dateTextOf(new Date(), COMPANY_TIME_ZONE)
}

// "2026-12-16" -> "Wednesday, 16 December 2026"
export function longDateText(dateText) {
  const date = new Date(dateText + 'T00:00:00.000Z')
  return WEEKDAY_NAMES[date.getUTCDay()] + ', ' + date.getUTCDate() + ' ' + MONTH_NAMES[date.getUTCMonth()] + ' ' + date.getUTCFullYear()
}

// All cells of a month: whole weeks (Monday to Sunday), so the first week starts
// with the last days of the previous month and the last week ends with the first
// days of the next month, like a real calendar.
// Each cell: { day, dateText, weekday, inMonth }.
export function buildCalendarCells(year, month) {
  // Day 0 of the NEXT month is the last day of this month, e.g. 31 for December.
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  // The weekday of the 1st: 0 = Sunday ... 6 = Saturday.
  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay()
  // Monday-first: how many days of the previous month fill the first week.
  // (firstWeekday + 6) % 7 turns 1 (Monday) into 0, 2 into 1, ... and 0 (Sunday) into 6.
  const daysBefore = (firstWeekday + 6) % 7
  // Whole weeks: round the number of cells up to a multiple of 7 (5 or 6 weeks).
  const totalCells = Math.ceil((daysBefore + daysInMonth) / 7) * 7

  const cells = []
  for (let index = 0; index < totalCells; index++) {
    // Date.UTC accepts day numbers outside the month: day 0 is the last day of the
    // previous month, day 32 of a 31-day month is the 1st of the next month, and so on.
    const date = new Date(Date.UTC(year, month, 1 - daysBefore + index))
    cells.push({
      day: date.getUTCDate(),
      dateText: date.toISOString().slice(0, 10),
      weekday: date.getUTCDay(),
      inMonth: date.getUTCMonth() === month,
    })
  }
  return cells
}

// A "YYYY-MM-DD" date moved by a number of days (negative = earlier).
// Example: addDays("2027-03-31", 1) -> "2027-04-01"
export function addDays(dateText, days) {
  const date = new Date(dateText + 'T00:00:00.000Z')
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

// The 7 cells of the week (Monday to Sunday) that contains this date,
// in the same shape as buildCalendarCells. Every day of a week is "in" it.
export function buildWeekCells(dateText) {
  const weekday = new Date(dateText + 'T00:00:00.000Z').getUTCDay()
  // How many days back to Monday: Monday 0, Tuesday 1, ... Sunday 6.
  const monday = addDays(dateText, -((weekday + 6) % 7))
  const cells = []
  for (let index = 0; index < 7; index++) {
    const cellDate = addDays(monday, index)
    const date = new Date(cellDate + 'T00:00:00.000Z')
    cells.push({ day: date.getUTCDate(), dateText: cellDate, weekday: date.getUTCDay(), inMonth: true })
  }
  return cells
}
