// Main purpose: Shows today's attendance and clock-in or clock-out controls.
import { CalendarOffIcon, Loader2Icon, LogInIcon, LogOutIcon } from 'lucide-react'
import { toast } from 'sonner'
import { ErrorState, LoadingRows } from '@/components/QueryState'
import { AttendanceStatusBadge, DayStatusBadge } from '@/components/StatusBadges'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { normalizeError } from '@/lib/apiError'
import { formatDate, formatMinutes, formatTime, shiftTimeText } from '@/lib/format'
import { useClockInMutation, useClockOutMutation, useGetTodayAttendanceQuery } from './attendanceApi'

function Detail({ label, value }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium tabular-nums">{value}</dd>
    </div>
  )
}

// Clock in / clock out for the logged-in employee's own record.
// One band: the day on the left, the times in the middle, the button on the right.
// Only shown when the user has an employee record and attendance:clock.
//   title      the card title (the dashboard uses "My attendance today")
//   shift      optional: today's shift (text or a small block), a fourth detail
//   embedded   optional: true when it sits inside another card (the dashboard's
//              "My day"); then it has no card border of its own and stacks its
//              parts when that card is narrow. Behaviour is the same either way.
//   variant    "workday": the Employee Dashboard presentation with a deep-teal
//              status band, the shift, three metrics and the clock button.
//              The default keeps every other page unchanged.
// Main card that shows the employee's today attendance and clock controls.
export function TodayAttendanceCard({ title = "Today's attendance", shift, embedded = false, variant = 'default' }) {
  const today = useGetTodayAttendanceQuery()
  const [clockIn, clockInState] = useClockInMutation()
  const [clockOut, clockOutState] = useClockOutMutation()
  const busy = clockInState.isLoading || clockOutState.isLoading

  // Today's attendance record, or null if the employee has not clocked in yet.
  let record = null
  if (today.data) {
    record = today.data.attendance
  }

  // The joining date of someone who has not joined yet (null = already joined).
  let startsOn = null
  if (today.data) {
    startsOn = today.data.startsOn
  }

  // The employee's own holiday on this date ({ date, name, category }), or null.
  // The backend uses the same rule as clock-in (an "everyone" holiday, or one of
  // the employee's religion), so clocking in would be refused on this day.
  let holiday = null
  if (today.data && today.data.holiday) {
    holiday = today.data.holiday
  }

  // "not_joined" = attendance has not started, "holiday" = no record and today is
  // the employee's holiday (no "Clock in" button), "not_started" = no record yet,
  // "working" = clocked in, "done" = clocked out.
  let status
  if (!record && startsOn) {
    status = 'not_joined'
  } else if (!record && holiday) {
    status = 'holiday'
  } else if (!record) {
    status = 'not_started'
  } else if (record.isOpen) {
    status = 'working'
  } else {
    status = 'done'
  }

  // Clock in, show the recorded time and allow a refresh on failure.
  async function handleClockIn() {
    try {
      const newRecord = await clockIn().unwrap()
      toast.success('Clocked in', { description: 'Recorded at ' + formatTime(newRecord.clockIn) + '.' })
    } catch (error) {
      toast.error('Attendance not updated', { description: normalizeError(error).message })
      today.refetch()
    }
  }

  async function handleClockOut() {
    try {
      const newRecord = await clockOut().unwrap()
      toast.success('Clocked out', { description: 'Recorded at ' + formatTime(newRecord.clockOut) + '.' })
    } catch (error) {
      toast.error('Attendance not updated', { description: normalizeError(error).message })
      today.refetch()
    }
  }

  let clockInText = '—'
  let clockOutText = '—'
  let workedText = '—'
  if (record) {
    clockInText = formatTime(record.clockIn)
    clockOutText = formatTime(record.clockOut)
    workedText = formatMinutes(record.workedMinutes)
  }

  // For an overnight shift time in the morning, the record (and this date) is last night's.
  // On a holiday the date is not called a working day.
  let dateText = 'Your attendance for today'
  if (today.data && holiday) {
    dateText = formatDate(today.data.workDate) + ' · Holiday'
  } else if (today.data) {
    dateText = formatDate(today.data.workDate) + ' (company working day)'
  }
  // The shift planned for this record, if there is one.
  if (record && record.shift) {
    dateText = dateText + ' · ' + record.shift.name + ' ' + shiftTimeText(record.shift)
  }

  // Employee Dashboard "My workday": status band, shift, metrics and clock
  // button.
  if (variant === 'workday') {
    const loaded = !today.isLoading && !today.isError && Boolean(today.data)

    let statusText = ''
    if (today.isLoading) {
      statusText = "Loading today's attendance…"
    } else if (today.isError) {
      statusText = "Today's attendance could not be loaded."
    } else if (status === 'not_joined') {
      statusText = 'Your attendance starts on ' + formatDate(startsOn) + '.'
    } else if (status === 'holiday') {
      statusText = 'No clock-in needed on a holiday.'
    } else if (status === 'not_started') {
      statusText = 'You have not clocked in today.'
    } else if (status === 'working') {
      statusText = 'You are clocked in. Clock out when you finish.'
    } else if (status === 'done') {
      statusText = record.isIncomplete ? 'Your clock-out is missing for today.' : "You have finished today's attendance."
    }

    let statusBadges = null
    if (loaded) {
      if (record) {
        statusBadges = (
          <>
            {record.status ? <DayStatusBadge status={record.status} /> : null}
            <AttendanceStatusBadge record={record} />
          </>
        )
      } else if (status === 'holiday') {
        statusBadges = <Badge variant="neutral">Holiday</Badge>
      } else if (status === 'not_joined') {
        statusBadges = <Badge variant="neutral">Not started</Badge>
      } else if (status === 'not_started') {
        statusBadges = <Badge variant="neutral">Not clocked in</Badge>
      }
    }

    const metrics = [
      { label: 'Clock in', value: clockInText },
      { label: 'Clock out', value: clockOutText },
      { label: 'Worked', value: workedText },
    ]

    return (
      <div className="flex flex-1 flex-col">
        <div className="bg-primary px-5 py-4 text-primary-foreground sm:px-6">
          <p className="text-xs font-medium text-primary-foreground opacity-80">{dateText}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
            <CardTitle className="text-xl text-primary-foreground">{title}</CardTitle>
            {statusBadges ? <span className="flex flex-wrap gap-1.5">{statusBadges}</span> : null}
          </div>
          <p className="mt-1.5 text-sm text-primary-foreground opacity-90">{statusText}</p>
          {holiday ? (
            <p className="mt-1.5 flex items-center gap-1.5 text-[13px] font-medium text-primary-foreground">
              <CalendarOffIcon className="size-4 shrink-0" aria-hidden="true" />
              Holiday: {holiday.name}
            </p>
          ) : null}
        </div>
        <div className="flex flex-1 flex-col gap-5 px-5 py-5 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">Today's shift</p>
            <p className="mt-0.5 text-sm font-medium">{shift || '—'}</p>
          </div>
          {today.isLoading ? (
            <LoadingRows rows={2} className="p-0" />
          ) : today.isError ? (
            <ErrorState error={today.error} onRetry={today.refetch} className="py-4" />
          ) : (
            <>
              <dl className="grid grid-cols-3 divide-x divide-[#D2D3CD] rounded-lg bg-[#F4F4F1] dark:divide-border/70 dark:bg-muted/45">
                {metrics.map((metric) => (
                  <div key={metric.label} className="min-w-0 px-3 py-3 first:pl-4 last:pr-4">
                    <dt className="text-[11px] font-medium text-muted-foreground">{metric.label}</dt>
                    <dd className="mt-0.5 truncate text-base font-semibold tabular-nums">{metric.value}</dd>
                  </div>
                ))}
              </dl>
              {status === 'not_started' || status === 'working' ? (
                <div className="flex flex-wrap items-center gap-3">
                  {status === 'not_started' ? (
                    <Button
                      size="lg"
                      onClick={handleClockIn}
                      disabled={busy}
                      className="w-full bg-[#C2FF3D] text-[#050505] hover:bg-[#B4F023] sm:w-auto dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary-hover"
                    >
                      {clockInState.isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <LogInIcon aria-hidden="true" />}
                      Clock in
                    </Button>
                  ) : null}
                  {status === 'working' ? (
                    <Button
                      size="lg"
                      onClick={handleClockOut}
                      disabled={busy}
                      className="w-full bg-[#C2FF3D] text-[#050505] hover:bg-[#B4F023] sm:w-auto dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary-hover"
                    >
                      {clockOutState.isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <LogOutIcon aria-hidden="true" />}
                      Clock out
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    )
  }

  let body
  if (today.isLoading) {
    body = <LoadingRows rows={2} className="flex-1 p-0" />
  } else if (today.isError) {
    body = <ErrorState error={today.error} onRetry={today.refetch} className="py-6" />
  } else {
    body = (
      <div className="flex flex-1 flex-wrap items-center justify-between gap-x-8 gap-y-5">
        <dl className="flex flex-wrap gap-x-8 gap-y-4">
          <Detail label="Clock in" value={clockInText} />
          <Detail label="Clock out" value={clockOutText} />
          <Detail label="Worked" value={workedText} />
          {shift ? <Detail label="Today's shift" value={shift} /> : null}
        </dl>
        {status === 'not_started' ? (
          <Button size="lg" onClick={handleClockIn} disabled={busy}>
            {clockInState.isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <LogInIcon aria-hidden="true" />}
            Clock in
          </Button>
        ) : null}
        {status === 'working' ? (
          <Button size="lg" onClick={handleClockOut} disabled={busy}>
            {clockOutState.isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <LogOutIcon aria-hidden="true" />}
            Clock out
          </Button>
        ) : null}
        {status === 'done' ? <p className="text-sm text-muted-foreground">You have finished today's attendance.</p> : null}
        {status === 'holiday' ? <p className="text-sm text-muted-foreground">No clock-in needed on a holiday.</p> : null}
      </div>
    )
  }

  const heading = (
    <div>
      <CardTitle>{title}</CardTitle>
      <CardDescription>{dateText}</CardDescription>
      {record ? (
        <div className="mt-2 flex flex-wrap gap-1">
          {record.status ? <DayStatusBadge status={record.status} /> : null}
          <AttendanceStatusBadge record={record} />
        </div>
      ) : null}
      {/* The holiday's name, also when a record exists (for example one HR added). */}
      {holiday ? (
        <p className="mt-2 flex items-center gap-2 text-sm font-medium text-accent">
          <CalendarOffIcon className="size-4 shrink-0" aria-hidden="true" />
          Holiday: {holiday.name}
        </p>
      ) : null}
      {today.data && status === 'not_started' ? <p className="mt-2 text-sm text-muted-foreground">You have not clocked in today.</p> : null}
      {status === 'not_joined' ? <p className="mt-2 text-sm text-muted-foreground">Your attendance starts on {formatDate(startsOn)}.</p> : null}
    </div>
  )

  // Inside another card: side by side only when that card is wide (@2xl = 672px).
  if (embedded) {
    return (
      <div className="flex flex-col gap-5 @2xl:flex-row @2xl:items-center @2xl:gap-x-10">
        {heading}
        {body}
      </div>
    )
  }

  return (
    <Card className="flex flex-col gap-5 p-5 md:flex-row md:flex-wrap md:items-center md:gap-x-10">
      {heading}
      {body}
    </Card>
  )
}
