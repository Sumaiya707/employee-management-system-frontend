// Main purpose: Draw the month grid for My Schedule with each day's items.
// My Schedule, month view: whole weeks, Monday first, like the Holiday Calendar.
// Each date cell shows that day's items as small labels.
import { COLUMN_HEADINGS } from '@/lib/calendarDates'
import { cn } from '@/lib/utils'
import { ScheduleItem } from './ScheduleItem'

// true when one of the items has this type.
// Check whether any item on the day has the given type.
function hasType(items, type) {
  return items.some((item) => item.type === type)
}

// One date cell: the day number and the day's items.
function DayCell({ cell, items, isToday }) {
  // Background: holidays and days off stand out, like on the Holiday Calendar.
  // Days of the previous and next month are greyed.
  let background = 'bg-card'
  if (hasType(items, 'holiday') && cell.inMonth) {
    background = 'bg-accent-soft'
  } else if (hasType(items, 'dayOff') || !cell.inMonth) {
    background = 'bg-muted'
  }

  // The day number: a filled circle for today, muted for the other months.
  let numberStyle = 'text-foreground'
  if (isToday) {
    numberStyle = 'bg-accent font-semibold text-accent-foreground'
  } else if (!cell.inMonth) {
    numberStyle = 'text-muted-foreground/70'
  }

  return (
    <div className={cn('flex min-h-14 min-w-0 flex-col gap-1 p-1 sm:min-h-28 sm:p-1.5', background)}>
      <span className={cn('flex size-6 items-center justify-center rounded-full text-xs tabular-nums sm:size-7 sm:text-sm', numberStyle)}>{cell.day}</span>
      {/* Phones: one small dot when the day has something (Week view shows the details). */}
      {items.length > 0 ? <span className="ml-1.5 size-1.5 rounded-full bg-foreground/40 sm:hidden" aria-hidden="true" /> : null}
      {/* Larger screens: one label per item. */}
      <div className="hidden min-w-0 flex-col gap-1 sm:flex">
        {items.map((item, index) => (
          <ScheduleItem key={index} item={item} compact faded={!cell.inMonth} />
        ))}
      </div>
    </div>
  )
}

// cells: from buildCalendarCells. daysByDate: { "YYYY-MM-DD": [items] }.
export function MonthView({ cells, daysByDate, today }) {
  return (
    // gap-px leaves a 1-pixel gap between the cells; the grid's border colour
    // shows through it, which draws one thin line between all cells.
    <div className="grid grid-cols-7 gap-px border-b bg-border">
      {/* Weekday headings from Monday to Sunday. */}
      {COLUMN_HEADINGS.map((heading) => (
        <div key={heading} className="bg-card py-2 text-center text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
          {heading}
        </div>
      ))}
      {/* Draw each calendar cell with its items. */}
      {cells.map((cell) => (
        <DayCell key={cell.dateText} cell={cell} items={daysByDate[cell.dateText] || []} isToday={cell.dateText === today} />
      ))}
    </div>
  )
}
