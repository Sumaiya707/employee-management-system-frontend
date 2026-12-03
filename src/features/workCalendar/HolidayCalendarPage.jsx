// Company Holiday Calendar (read-only). Everyone with leave:request can open it
// (Super Admin, HR and Employee). It READS the existing work calendar
// (GET /api/work-calendar) and only shows it: holidays are managed on the Work
// Calendar page by HR and the Super Admin, weekend days by the Super Admin.
// HR and the Super Admin (leave:manage) see every holiday. Everyone else sees only
// their own holidays (everyone holidays and those of their religion): the backend
// sends employees nothing else, and the page also checks appliesToMe.
//
// Dates are handled in UTC ("Date.UTC" and "getUTC..."), so the computer's own
// time zone can never move a date to the day before or after.
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { useState } from 'react'
import { Popover } from 'radix-ui'
import { PageHeader } from '@/components/PageHeader'
import { ErrorState, LoadingBlock } from '@/components/QueryState'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useSession } from '@/features/auth/useSession'
import { HOLIDAY_APPLIES_TO_LABELS, HOLIDAY_CATEGORY_LABELS } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useGetWorkCalendarQuery } from './workCalendarApi'

// The company week starts on Monday. The column headings in that order:
const COLUMN_HEADINGS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
// Full weekday names. JavaScript numbers the days 0 = Sunday ... 6 = Saturday.
const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// A number as two digits: 5 -> "05".
function twoDigits(number) {
  if (number < 10) {
    return '0' + number
  }
  return String(number)
}

// Today on this computer: { year, month (0 = January), text: "YYYY-MM-DD" }.
function getToday() {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  return { year: year, month: month, text: year + '-' + twoDigits(month + 1) + '-' + twoDigits(now.getDate()) }
}

// "2026-12-16" -> "Wednesday, 16 December 2026"
function longDateText(dateText) {
  const date = new Date(dateText + 'T00:00:00.000Z')
  return WEEKDAY_NAMES[date.getUTCDay()] + ', ' + date.getUTCDate() + ' ' + MONTH_NAMES[date.getUTCMonth()] + ' ' + date.getUTCFullYear()
}

// All cells of the calendar: whole weeks (Monday to Sunday), so the first week starts
// with the last days of the previous month and the last week ends with the first
// days of the next month, like a real calendar.
// Each cell: { day, dateText, weekday, inMonth }.
function buildCalendarCells(year, month) {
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

// A holiday as a small coloured label inside its date cell. Clicking it opens a
// small box (popover) with the holiday's name, full date, who it is for, and
// whether its date is still tentative.
function HolidayEvent({ holiday, faded }) {
  // Older holidays have no category yet: they are shown as a plain "Holiday".
  let categoryText = 'Holiday'
  if (holiday.category) {
    categoryText = HOLIDAY_CATEGORY_LABELS[holiday.category] + ' holiday'
  }
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          className={cn(
            'w-full truncate rounded px-1.5 py-0.5 text-left text-[11px] leading-4 font-medium',
            'bg-accent text-accent-foreground hover:bg-accent/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
            faded ? 'opacity-50' : ''
          )}
        >
          {holiday.name}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content sideOffset={6} align="start" className="z-50 w-64 rounded-md border bg-popover p-3 text-popover-foreground shadow-lg">
          <p className="text-xs font-medium text-muted-foreground">{categoryText}</p>
          <p className="mt-1 font-semibold">{holiday.name}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{longDateText(holiday.date)}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">For: {HOLIDAY_APPLIES_TO_LABELS[holiday.appliesTo]}</p>
          {/* Tentative: the date may still change after the official announcement. */}
          {holiday.dateStatus === 'tentative' ? (
            <Badge variant="warning" className="mt-2">
              Tentative date
            </Badge>
          ) : null}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

// One date cell: the day number, and the holiday labels of that day.
function DayCell({ cell, holidays, isWeekend, isToday }) {
  const isHoliday = holidays.length > 0

  // Background: a holiday always wins over the weekend grey; days of the
  // previous and next month are greyed too. (Solid colours, so the grid lines
  // behind the cells do not shine through.)
  let background = 'bg-card'
  if (isHoliday && cell.inMonth) {
    background = 'bg-accent-soft'
  } else if (isWeekend || !cell.inMonth) {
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
    <div className={cn('flex h-14 min-w-0 flex-col gap-1 p-1 sm:h-28 sm:p-1.5', background)}>
      <span className={cn('flex size-6 items-center justify-center rounded-full text-xs tabular-nums sm:size-7 sm:text-sm', numberStyle)}>{cell.day}</span>
      {/* Phones: a small dot only (the names are in the list below the calendar). */}
      {isHoliday ? <span className={cn('ml-1.5 size-1.5 rounded-full bg-accent sm:hidden', cell.inMonth ? '' : 'opacity-50')} aria-hidden="true" /> : null}
      {/* Larger screens: one label per holiday. */}
      <div className="hidden min-w-0 flex-col gap-1 sm:flex">
        {holidays.map((holiday) => (
          <HolidayEvent key={holiday.name + holiday.appliesTo} holiday={holiday} faded={!cell.inMonth} />
        ))}
      </div>
    </div>
  )
}

// The small explanation of the colours.
function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
      <span className="flex items-center gap-1.5">
        <span className="h-3 w-5 rounded-sm bg-accent" aria-hidden="true" />
        Holiday
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-3 rounded-sm border bg-muted" aria-hidden="true" />
        Weekend
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-3.5 rounded-full bg-accent" aria-hidden="true" />
        Today
      </span>
    </div>
  )
}

export default function HolidayCalendarPage() {
  const calendar = useGetWorkCalendarQuery()
  const { can } = useSession()
  // HR and the Super Admin manage the holidays, so they see all of them.
  const seesAllHolidays = can('leave:manage')
  const today = getToday()
  // The month on screen. month: 0 = January ... 11 = December.
  const [shown, setShown] = useState({ year: today.year, month: today.month })

  // Previous / Next month. Going back from January gives December of the year
  // before; going forward from December gives January of the next year.
  function goToPreviousMonth() {
    if (shown.month === 0) {
      setShown({ year: shown.year - 1, month: 11 })
    } else {
      setShown({ year: shown.year, month: shown.month - 1 })
    }
  }
  function goToNextMonth() {
    if (shown.month === 11) {
      setShown({ year: shown.year + 1, month: 0 })
    } else {
      setShown({ year: shown.year, month: shown.month + 1 })
    }
  }
  function goToToday() {
    setShown({ year: today.year, month: today.month })
  }

  const header = <PageHeader title="Holiday Calendar" description="Company holidays and weekly days off. Holidays are managed on the Work Calendar." />

  if (calendar.isLoading) {
    return (
      <>
        {header}
        <LoadingBlock />
      </>
    )
  }
  if (calendar.isError) {
    return (
      <>
        {header}
        <ErrorState error={calendar.error} onRetry={calendar.refetch} />
      </>
    )
  }

  const monthTitle = MONTH_NAMES[shown.month] + ' ' + shown.year
  // "2026-12-": every date of the shown month starts with this text.
  const monthPrefix = shown.year + '-' + twoDigits(shown.month + 1) + '-'

  // The holidays of each date, e.g. { "2026-12-16": [the Victory Day holiday] }.
  // A list per date, because two religions can have a holiday on the same date.
  // The backend already sorts the holidays by date.
  const holidaysByDate = {}
  const holidaysThisMonth = []
  for (const holiday of calendar.data.holidays) {
    // An employee sees only their own holidays (appliesToMe comes from the backend).
    if (!seesAllHolidays && !holiday.appliesToMe) {
      continue
    }
    if (!holidaysByDate[holiday.date]) {
      holidaysByDate[holiday.date] = []
    }
    holidaysByDate[holiday.date].push(holiday)
    if (holiday.date.startsWith(monthPrefix)) {
      holidaysThisMonth.push(holiday)
    }
  }

  const cells = buildCalendarCells(shown.year, shown.month)

  return (
    <>
      {header}

      {!calendar.data.configured ? (
        <Alert className="mb-6">The holiday calendar has not been set up yet. It is set up on the Work Calendar page.</Alert>
      ) : null}

      <Card className="overflow-hidden">
        {/* Month heading with Today, Previous and Next, like a calendar app. */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
          <h2 className="text-lg font-semibold tracking-tight">{monthTitle}</h2>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={goToToday}>
              Today
            </Button>
            <div className="flex">
              <Button variant="outline" size="icon-sm" className="rounded-r-none" onClick={goToPreviousMonth} aria-label="Previous month">
                <ChevronLeftIcon aria-hidden="true" />
              </Button>
              <Button variant="outline" size="icon-sm" className="-ml-px rounded-l-none" onClick={goToNextMonth} aria-label="Next month">
                <ChevronRightIcon aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>

        {/* The weekday headings and the date cells: 7 equal columns, Monday first.
            gap-px leaves a 1-pixel gap between the cells; the grid's border colour
            shows through it, which draws one thin line between all cells. */}
        <div className="grid grid-cols-7 gap-px border-b bg-border">
          {COLUMN_HEADINGS.map((heading) => (
            <div key={heading} className="bg-card py-2 text-center text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              {heading}
            </div>
          ))}
          {cells.map((cell) => (
            <DayCell
              key={cell.dateText}
              cell={cell}
              holidays={holidaysByDate[cell.dateText] || []}
              isWeekend={calendar.data.weekendDays.includes(cell.weekday)}
              isToday={cell.dateText === today.text}
            />
          ))}
        </div>

        <div className="px-4 py-3 sm:px-5">
          <Legend />
        </div>
      </Card>

      {/* The holidays of the shown month as a list: readable on every screen size. */}
      <Card className="mt-6">
        <CardHeader>
          <div>
            <CardTitle>Holidays in {monthTitle}</CardTitle>
            <CardDescription>From the company Work Calendar.</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {holidaysThisMonth.length === 0 ? (
            <p className="text-sm text-muted-foreground">No holidays this month.</p>
          ) : (
            <ul className="divide-y">
              {holidaysThisMonth.map((holiday) => {
                const date = new Date(holiday.date + 'T00:00:00.000Z')
                return (
                  <li key={holiday.date + holiday.appliesTo} className="flex items-center gap-3 py-2.5">
                    {/* A small date tile: the month on top, the day number below. */}
                    <div className="flex w-12 shrink-0 flex-col items-center rounded-md border bg-accent-soft py-1">
                      <span className="text-[10px] font-semibold text-accent-soft-foreground uppercase">{MONTH_NAMES[date.getUTCMonth()].slice(0, 3)}</span>
                      <span className="text-base leading-5 font-semibold tabular-nums">{date.getUTCDate()}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{holiday.name}</p>
                      <p className="text-sm text-muted-foreground">{longDateText(holiday.date)}</p>
                      {/* Who gets the day off, and the kind of holiday (if set). */}
                      <p className="text-sm text-muted-foreground">
                        For: {HOLIDAY_APPLIES_TO_LABELS[holiday.appliesTo]}
                        {holiday.category ? ' · ' + HOLIDAY_CATEGORY_LABELS[holiday.category] : ''}
                      </p>
                    </div>
                    {holiday.dateStatus === 'tentative' ? <Badge variant="warning">Tentative</Badge> : null}
                  </li>
                )
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  )
}
