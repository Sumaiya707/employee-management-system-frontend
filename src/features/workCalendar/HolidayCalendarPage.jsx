// Main purpose: Shows the read-only company holiday calendar for employees.
// Company Holiday Calendar (read-only). Everyone with leave:request can open it
// (Super Admin, HR and Employee). It READS the existing work calendar
// (GET /api/work-calendar) and only shows it: holidays are managed on the Holiday
// Calendar page under Holiday Settings by HR and the Super Admin; the weekend days
// section there is visible to the Super Admin only.
// HR and the Super Admin (leave:manage) see every holiday. Everyone else sees only
// their own holidays (everyone holidays and those of their religion): the backend
// sends employees nothing else, and the page also checks appliesToMe.
//
// Dates are handled in UTC ("Date.UTC" and "getUTC..."), so the computer's own
// time zone can never move a date to the day before or after. The date helpers
// are shared with the My Schedule page (src/lib/calendarDates.js).
//
// The next holiday is in the page heading, so it is easy to spot at the top.
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { useState } from 'react'
import { Popover } from 'radix-ui'
import { Link } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { ErrorState, LoadingBlock } from '@/components/QueryState'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useSession } from '@/features/auth/useSession'
import { buildCalendarCells, COLUMN_HEADINGS, getToday, longDateText, MONTH_NAMES, twoDigits } from '@/lib/calendarDates'
import { countDays, HOLIDAY_APPLIES_TO_LABELS, HOLIDAY_CATEGORY_LABELS } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useGetWorkCalendarQuery } from './workCalendarApi'

// "National holiday". Older holidays have no category yet: just "Holiday".
function categoryText(holiday) {
  if (holiday.category) {
    return HOLIDAY_CATEGORY_LABELS[holiday.category] + ' holiday'
  }
  return 'Holiday'
}

// Dates that may still change after the official announcement.
function TentativeBadge() {
  return (
    <Badge variant="warning" dot>
      Tentative date
    </Badge>
  )
}

// A small date tile: the month on top, the day number below.
function DateTile({ dateText }) {
  const month = Number(dateText.slice(5, 7)) - 1
  return (
    <div className="flex w-11 shrink-0 flex-col items-center rounded-md bg-chart-3/12 py-1 dark:bg-[#443216] dark:text-[#fbe7bd]" aria-hidden="true">
      <span className="text-[10px] font-medium text-muted-foreground uppercase dark:text-[#e3c99a]">{MONTH_NAMES[month].slice(0, 3)}</span>
      <span className="text-base leading-5 font-semibold tabular-nums">{Number(dateText.slice(8, 10))}</span>
    </div>
  )
}

// One date of the calendar: the day number, and the holiday's name.
// A date with a holiday is a button: it opens a small box with the details.
function DayCell({ cell, holidays, isWeekend, isToday }) {
  // A date is a holiday when at least one holiday falls on it.
  const isHoliday = holidays.length > 0

  let background = ''
  if (isHoliday) {
    background = cell.inMonth
      ? 'bg-chart-3/12 hover:bg-chart-3/20 dark:bg-[#443216] dark:hover:bg-[#533d1a]'
      : 'hover:bg-muted'
  } else if (isWeekend) {
    background = 'bg-muted/60 dark:bg-muted/80'
  }

  // The day number: a filled circle for today, faint for the other months.
  let numberStyle = ''
  if (isToday) {
    numberStyle = 'bg-accent font-semibold text-accent-foreground'
  } else if (!cell.inMonth) {
    numberStyle = 'text-muted-foreground/60 dark:text-muted-foreground/75'
  } else if (isWeekend && !isHoliday) {
    numberStyle = 'text-muted-foreground'
  }

  // Phones: a roomy fixed height. Larger screens: taller calendar cells with a
  // readable holiday name; the page scrolls when the month needs more room.
  const cellStyle = cn(
    'flex min-h-24 min-w-0 flex-col items-start gap-1.5 border-t border-l p-1.5 text-left sm:min-h-[clamp(7rem,14svh,10.5rem)] sm:gap-2 sm:p-2.5 [&:nth-child(7n+1)]:border-l-0',
    background,
    // A thin accent line around today.
    isToday ? 'ring-1 ring-accent/50 ring-inset dark:ring-accent/80' : '',
  )
  const dayNumber = (
    <span
      aria-current={isToday ? 'date' : undefined}
      className={cn('flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-medium tabular-nums sm:size-8 sm:text-sm', numberStyle)}
    >
      {cell.day}
    </span>
  )

  if (!isHoliday) {
    return <div className={cellStyle}>{dayNumber}</div>
  }

  // One holiday: its name on up to two lines. Several: the first name and "+1 more".
  let otherText = ''
  if (holidays.length > 1) {
    otherText = '+' + (holidays.length - 1) + ' more'
  }
  // The popover lists every holiday on this date with its details.
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button type="button" className={cn(cellStyle, 'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset')}>
          {dayNumber}
          <span className={cn('w-full min-w-0 text-[11px] leading-[15px] sm:text-[13px] sm:leading-[17px]', cell.inMonth ? 'font-medium dark:text-[#f6dca4]' : 'text-muted-foreground')}>
            <span className={otherText ? 'block truncate' : 'line-clamp-2 break-words'}>{holidays[0].name}</span>
            {otherText ? <span className="block text-muted-foreground">{otherText}</span> : null}
          </span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          sideOffset={6}
          align="start"
          collisionPadding={12}
          className="z-50 w-64 divide-y rounded-lg border bg-popover px-4 text-popover-foreground shadow-lg outline-none"
        >
          {holidays.map((holiday) => (
            <div key={holiday.name + holiday.appliesTo} className="py-3">
              <p className="text-sm font-semibold">{holiday.name}</p>
              <p className="mt-0.5 text-[13px] text-muted-foreground">{longDateText(holiday.date)}</p>
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                {categoryText(holiday)} · {HOLIDAY_APPLIES_TO_LABELS[holiday.appliesTo]}
              </p>
              {holiday.dateStatus === 'tentative' ? (
                <div className="mt-2">
                  <TentativeBadge />
                </div>
              ) : null}
            </div>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

// The small explanation of the colours.
function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t px-4 py-2.5 text-xs text-muted-foreground">
      <span className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-full bg-accent" aria-hidden="true" />
        Today
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-sm bg-chart-3/40 dark:bg-[#ecc47a]" aria-hidden="true" />
        Holiday
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-sm border bg-muted" aria-hidden="true" />
        Weekend
      </span>
    </div>
  )
}

// The first holiday from today on. onShow opens its month in the calendar
// (null = that month is already on screen).
function NextHolidayCard({ holiday, todayText, onShow }) {
  // countDays counts both days, so 2 means "tomorrow".
  const daysAway = countDays(todayText, holiday.date) - 1
  let whenText = 'In ' + daysAway + ' days'
  if (daysAway === 0) {
    whenText = 'Today'
  } else if (daysAway === 1) {
    whenText = 'Tomorrow'
  }

  return (
    <Card className="flex w-full items-center gap-3 p-2.5 pr-4 sm:w-auto">
      <DateTile dateText={holiday.date} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h2 className="text-sm font-semibold">
            <span className="font-normal text-muted-foreground">Next holiday: </span>
            {holiday.name}
          </h2>
          <Badge variant="accent">{whenText}</Badge>
          {holiday.dateStatus === 'tentative' ? <TentativeBadge /> : null}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[13px] text-muted-foreground">
          {longDateText(holiday.date)}
          {onShow ? (
            <Button variant="link" size="sm" className="h-auto px-0" onClick={onShow}>
              Show in calendar
            </Button>
          ) : null}
        </div>
      </div>
    </Card>
  )
}

// The title of the page. children = the next holiday (after the calendar has loaded).
function CalendarHeader({ canManage, children }) {
  return (
    <PageHeader
      title="Holiday Calendar"
      description="Company holidays and weekly days off."
      actions={
        <>
          {children}
          {canManage ? (
            <Button asChild variant="outline">
              <Link to="/work-calendar">Manage holidays</Link>
            </Button>
          ) : null}
        </>
      }
    />
  )
}

export default function HolidayCalendarPage() {
  // Loads the calendar and reads the user's permissions.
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

  // Show a loading or error screen until the calendar is ready.
  if (calendar.isLoading) {
    return (
      <>
        <CalendarHeader canManage={seesAllHolidays} />
        <LoadingBlock />
      </>
    )
  }
  if (calendar.isError) {
    return (
      <>
        <CalendarHeader canManage={seesAllHolidays} />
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
  // The first holiday from today on, or null.
  let nextHoliday = null
  for (const holiday of calendar.data.holidays) {
    // An employee sees only their own holidays (appliesToMe comes from the backend).
    if (!seesAllHolidays && !holiday.appliesToMe) {
      continue
    }
    if (nextHoliday === null && holiday.date >= today.text) {
      nextHoliday = holiday
    }
    if (!holidaysByDate[holiday.date]) {
      holidaysByDate[holiday.date] = []
    }
    holidaysByDate[holiday.date].push(holiday)
  }

  const cells = buildCalendarCells(shown.year, shown.month)
  const isThisMonth = shown.year === today.year && shown.month === today.month

  // "Show in calendar": only when the next holiday's month is not on screen yet.
  let showNextHoliday = null
  if (nextHoliday && !nextHoliday.date.startsWith(monthPrefix)) {
    showNextHoliday = () => setShown({ year: Number(nextHoliday.date.slice(0, 4)), month: Number(nextHoliday.date.slice(5, 7)) - 1 })
  }

  return (
    <>
      <CalendarHeader canManage={seesAllHolidays}>
        {nextHoliday ? <NextHolidayCard holiday={nextHoliday} todayText={today.text} onShow={showNextHoliday} /> : null}
      </CalendarHeader>

      {!calendar.data.configured ? (
        <Alert className="mb-4">The holiday calendar has not been set up yet. It is set up under Holiday Settings.</Alert>
      ) : null}

      <Card className="overflow-hidden">
        {/* Month navigation: previous, next and jump to today. */}
        <div className="flex items-center justify-between gap-3 px-3 py-2 sm:px-4">
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon-sm" onClick={goToPreviousMonth} aria-label="Previous month">
              <ChevronLeftIcon aria-hidden="true" />
            </Button>
            <Button variant="ghost" size="icon-sm" onClick={goToNextMonth} aria-label="Next month">
              <ChevronRightIcon aria-hidden="true" />
            </Button>
            <h2 className="ml-1.5 text-base font-semibold" aria-live="polite">
              {monthTitle}
            </h2>
          </div>
          <Button variant="outline" size="sm" onClick={goToToday} disabled={isThisMonth}>
            Today
          </Button>
        </div>

        {/* The weekday headings, then the dates: 7 equal columns, Monday first. */}
        <div className="grid grid-cols-7 border-t bg-muted/40 dark:bg-muted/70">
          {COLUMN_HEADINGS.map((heading) => (
            <div key={heading} className="py-2 text-center text-xs font-medium text-muted-foreground sm:text-[13px] dark:text-[#c9dbd0]">
              {heading}
            </div>
          ))}
        </div>
        {/* Render one day cell for every date of the month grid. */}
        <div className="grid grid-cols-7">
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
        <Legend />
      </Card>
    </>
  )
}
