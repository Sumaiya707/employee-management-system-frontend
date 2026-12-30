// Main purpose: Formats past dates as friendly relative time text.

// Turns a date into friendly text such as "3 days ago" or "yesterday".
// Uses the browser's built-in Intl.RelativeTimeFormat, so no package is needed.

// Time unit lengths in milliseconds.
const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const MONTH = 30 * DAY
const YEAR = 365 * DAY

// Describe how long ago a date was
export function timeAgo(value) {
  if (!value) {
    return ''
  }
  const difference = Date.now() - new Date(value).getTime()
  // numeric: 'auto' writes "yesterday" instead of "1 day ago"
  const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

  // Pick the largest unit that fits the time difference
  if (difference < MINUTE) {
    return 'just now'
  }
  if (difference < HOUR) {
    return formatter.format(-Math.floor(difference / MINUTE), 'minute')
  }
  if (difference < DAY) {
    return formatter.format(-Math.floor(difference / HOUR), 'hour')
  }
  if (difference < MONTH) {
    return formatter.format(-Math.floor(difference / DAY), 'day')
  }
  if (difference < YEAR) {
    return formatter.format(-Math.floor(difference / MONTH), 'month')
  }
  return formatter.format(-Math.floor(difference / YEAR), 'year')
}
