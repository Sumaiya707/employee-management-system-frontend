// Main purpose: Draw the week view for My Schedule with full item details for each day.
// My Schedule, week view: seven day columns, Monday to Sunday (not an hourly
// grid). Each column lists that day's items with their full text, e.g.
// "Day Shift · 09:00–17:00". On smaller screens the days are rows: date left, items right.
import { COLUMN_HEADINGS, MONTH_NAMES } from '@/lib/calendarDates'
import { cn } from '@/lib/utils'
import { ScheduleItem } from './ScheduleItem'

// cells: from buildWeekCells. daysByDate: { "YYYY-MM-DD": [items] }.
export function WeekView({ cells, daysByDate, today }) {
  return (
    <div className="grid grid-cols-1 gap-px border-b bg-border xl:grid-cols-7">
      {cells.map((cell, index) => {
        // Get this day's items and whether it is today.
        const items = daysByDate[cell.dateText] || []
        const isToday = cell.dateText === today
        const month = MONTH_NAMES[Number(cell.dateText.slice(5, 7)) - 1].slice(0, 3)
        return (
          <div key={cell.dateText} className="flex min-w-0 gap-3 bg-card px-4 py-2.5 xl:min-h-64 xl:flex-col xl:gap-2 xl:p-2">
            {/* The day heading: "Mon", and the date in a circle when it is today. */}
            {/* Day names and dates stay compact on phones and sit above items on wide screens. */}
            <div className="flex w-28 shrink-0 items-center gap-2 self-start xl:w-auto">
              <span className="w-8 text-xs font-semibold text-muted-foreground xl:w-auto">{COLUMN_HEADINGS[index]}</span>
              <span
                className={cn(
                  'flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 text-sm tabular-nums',
                  isToday ? 'bg-accent font-semibold text-accent-foreground' : 'text-foreground'
                )}
              >
                {cell.day} {month}
              </span>
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              {/* List full details for each item on this day. */}
              {items.map((item, itemIndex) => (
                <ScheduleItem key={itemIndex} item={item} />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
