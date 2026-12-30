// Main purpose: Show the logged-in user's own schedule as a month or week calendar.
// My Schedule: the logged-in person's own shifts, days off, holidays and
// approved / pending leave, as a month or week calendar (Monday first).
// Everyone with roster:view can open it; the backend only ever returns the
// person's OWN schedule (GET /api/schedule), worked out with the same rules as
// attendance, leave and the Holiday Calendar. This page only draws it.
//
// The page keeps one "reference date" (Bangladesh today at first) and the view
// (month or week). From those it works out the visible days and asks the
// backend for exactly that period.
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState, ErrorState, LoadingBlock } from '@/components/QueryState'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { SegmentedTabs } from '@/components/ui/tabs'
import { addDays, buildCalendarCells, buildWeekCells, MONTH_NAMES, todayInBangladesh, twoDigits } from '@/lib/calendarDates'
import { MonthView } from './MonthView'
import { ScheduleLegend } from './ScheduleItem'
import { WeekView } from './WeekView'
import { useGetMyScheduleQuery } from './scheduleApi'

// The Month / Week tabs above the calendar.
const VIEW_TABS = [
  { value: 'month', label: 'Month' },
  { value: 'week', label: 'Week' },
]

// "2030-03-15" -> { year: 2030, month: 2 } (month: 0 = January)
function yearAndMonth(dateText) {
  return { year: Number(dateText.slice(0, 4)), month: Number(dateText.slice(5, 7)) - 1 }
}

// The 1st of the month before (step -1) or after (step 1) this date's month.
function otherMonthStart(dateText, step) {
  const { year, month } = yearAndMonth(dateText)
  const date = new Date(Date.UTC(year, month + step, 1))
  return date.getUTCFullYear() + '-' + twoDigits(date.getUTCMonth() + 1) + '-01'
}

// "2030-03-04" -> "4 Mar 2030"
function shortDateText(dateText) {
  const { year, month } = yearAndMonth(dateText)
  return Number(dateText.slice(8, 10)) + ' ' + MONTH_NAMES[month].slice(0, 3) + ' ' + year
}

export default function SchedulePage() {
  const today = todayInBangladesh()
  // "month" or "week". Phones start with the week: it has room for each day's details.
  const [view, setView] = useState(window.innerWidth < 640 ? 'week' : 'month')
  const [referenceDate, setReferenceDate] = useState(today)

  // The visible days, and the heading above the calendar.
  let cells
  let title
  if (view === 'month') {
    const { year, month } = yearAndMonth(referenceDate)
    cells = buildCalendarCells(year, month)
    title = MONTH_NAMES[month] + ' ' + year
  } else {
    cells = buildWeekCells(referenceDate)
    title = shortDateText(cells[0].dateText) + ' – ' + shortDateText(cells[6].dateText)
  }
  const from = cells[0].dateText
  const to = cells[cells.length - 1].dateText

  // Load the schedule for exactly the visible date range.
  const schedule = useGetMyScheduleQuery({ from: from, to: to })

  // Previous / Next: one month or one week. Today: back to the current date.
  function goBack() {
    setReferenceDate(view === 'month' ? otherMonthStart(referenceDate, -1) : addDays(referenceDate, -7))
  }
  function goForward() {
    setReferenceDate(view === 'month' ? otherMonthStart(referenceDate, 1) : addDays(referenceDate, 7))
  }
  function goToToday() {
    setReferenceDate(today)
  }

  // The items of each date, e.g. { "2030-03-04": [{ type: "shift", ... }] }.
  const daysByDate = {}
  if (schedule.data) {
    for (const day of schedule.data.days) {
      daysByDate[day.date] = day.items
    }
  }

  const header = <PageHeader title="My Schedule" description="Your shifts, days off, holidays and leave." />

  // Show loading, error and no-employee-record states before the calendar.
  if (schedule.isLoading) {
    return (
      <>
        {header}
        <LoadingBlock />
      </>
    )
  }
  if (schedule.isError) {
    return (
      <>
        {header}
        <ErrorState error={schedule.error} onRetry={schedule.refetch} />
      </>
    )
  }
  if (schedule.data && !schedule.data.hasEmployeeRecord) {
    return (
      <>
        {header}
        <Card>
          <EmptyState title="No personal schedule" text="Your account has no employee record, so there is no personal work schedule to show." />
        </Card>
      </>
    )
  }

  return (
    <>
      {header}
      <Card className="overflow-hidden">
        {/* Heading with Month / Week, Today, Previous and Next, like a calendar app. */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
          <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
          <div className="flex flex-wrap items-center gap-2">
            {/* Thinner track (p-0.5) so it matches the 32px buttons beside it. */}
            <SegmentedTabs label="Calendar view" size="sm" options={VIEW_TABS} value={view} onChange={setView} className="p-0.5" />
            <Button variant="outline" size="sm" onClick={goToToday}>
              Today
            </Button>
            <div className="flex">
              <Button variant="outline" size="icon-sm" className="rounded-r-none" onClick={goBack} aria-label={view === 'month' ? 'Previous month' : 'Previous week'}>
                <ChevronLeftIcon aria-hidden="true" />
              </Button>
              <Button variant="outline" size="icon-sm" className="-ml-px rounded-l-none" onClick={goForward} aria-label={view === 'month' ? 'Next month' : 'Next week'}>
                <ChevronRightIcon aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>

        {/* Draw the selected month or week grid. */}
        {view === 'month' ? <MonthView cells={cells} daysByDate={daysByDate} today={today} /> : <WeekView cells={cells} daysByDate={daysByDate} today={today} />}

        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-5">
          {/* Colour key for the schedule item types. */}
          <ScheduleLegend />
          {/* While another month or week loads, the old labels are not shown for the new dates. */}
          {schedule.isFetching ? <span className="text-xs text-muted-foreground">Loading…</span> : null}
        </div>
      </Card>
      {view === 'month' ? <p className="mt-3 text-sm text-muted-foreground sm:hidden">Tip: use Week to see each day's details on a phone.</p> : null}
    </>
  )
}
