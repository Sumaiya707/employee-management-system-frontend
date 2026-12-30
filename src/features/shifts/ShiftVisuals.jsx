// Main purpose: Small visual components for shift working days and hours.
// Small pictures of a shift: its working days and its hours.
import { WEEKDAY_SHORT, shiftTimeText, workingDaysText } from '@/lib/format'
import { cn } from '@/lib/utils'

// Monday first. The backend numbers the days 0 = Sunday ... 6 = Saturday.
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]

// Seven small letters; the working days are filled in.
// Highlights the working days and reads the full list for screen readers.
export function WorkingDays({ days }) {
  return (
    <span className="flex gap-1">
      <span className="sr-only">{workingDaysText(days)}</span>
      {WEEK_ORDER.map((day) => (
        <span
          key={day}
          aria-hidden="true"
          title={WEEKDAY_SHORT[day]}
          className={cn(
            'flex size-5 items-center justify-center rounded text-[10px] font-medium',
            days.includes(day) ? 'bg-accent-soft text-accent-soft-foreground' : 'text-muted-foreground/60',
          )}
        >
          {WEEKDAY_SHORT[day].slice(0, 1)}
        </span>
      ))}
    </span>
  )
}

// Converts a time into its position on the day bar.
// "06:00" -> 25 (percent of the day).
function percentOfDay(time) {
  const hours = Number(time.slice(0, 2))
  const minutes = Number(time.slice(3, 5))
  return ((hours * 60 + minutes) / (24 * 60)) * 100
}

// The shift's hours on a bar from 0:00 to 24:00.
// Draws the shift time on a 24-hour bar.
export function HoursBar({ shift }) {
  const start = percentOfDay(shift.startTime)
  const end = percentOfDay(shift.endTime)

  // An overnight shift fills the end of the bar and its beginning.
  let parts = [{ left: start, width: end - start }]
  if (shift.isOvernight) {
    parts = [
      { left: start, width: 100 - start },
      { left: 0, width: end },
    ]
  }

  return (
    <div>
      <p className="text-sm tabular-nums">{shiftTimeText(shift)}</p>
      <div className="relative mt-1.5 h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        {parts.map((part) => (
          <span key={part.left} className="absolute inset-y-0 bg-accent" style={{ left: part.left + '%', width: part.width + '%' }} />
        ))}
      </div>
    </div>
  )
}
