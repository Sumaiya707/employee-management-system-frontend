// My Schedule, week view: seven day columns, Monday to Sunday (not an hourly
// grid). Each column lists that day's items with their full text, e.g.
// "Day Shift · 09:00–17:00". On phones the days are stacked one under another.
import { COLUMN_HEADINGS, MONTH_NAMES } from '@/lib/calendarDates'
import { cn } from '@/lib/utils'
import { ScheduleItem } from './ScheduleItem'

// cells: from buildWeekCells. daysByDate: { "YYYY-MM-DD": [items] }.
export function WeekView({ cells, daysByDate, today }) {
  return (
    <div className="grid grid-cols-1 gap-px border-b bg-border sm:grid-cols-7">
      {cells.map((cell, index) => {
        const items = daysByDate[cell.dateText] || []
        const isToday = cell.dateText === today
        const month = MONTH_NAMES[Number(cell.dateText.slice(5, 7)) - 1].slice(0, 3)
        return (
          <div key={cell.dateText} className="flex min-w-0 flex-col gap-2 bg-card p-2 sm:min-h-64">
            {/* The day heading: "Mon", and the date in a circle when it is today. */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{COLUMN_HEADINGS[index]}</span>
              <span
                className={cn(
                  'flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 text-sm tabular-nums',
                  isToday ? 'bg-accent font-semibold text-accent-foreground' : 'text-foreground'
                )}
              >
                {cell.day} {month}
              </span>
            </div>
            {items.map((item, itemIndex) => (
              <ScheduleItem key={itemIndex} item={item} />
            ))}
          </div>
        )
      })}
    </div>
  )
}
