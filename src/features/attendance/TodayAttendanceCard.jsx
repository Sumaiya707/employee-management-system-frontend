// এই ফাইল আজকের attendance দেখায় এবং employee-কে Clock in / Clock out করতে দেয়।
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

// Attendance-এর ছোট ছোট information দেখানোর component।
function Detail({ label, value }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium tabular-nums">{value}</dd>
    </div>
  )
}

// ********** TODAY'S ATTENDANCE DATA *****************
// Logged-in employee-এর আজকের attendance এবং clock controls দেখায়।
export function TodayAttendanceCard({ title = "Today's Attendance", shift, embedded = false, variant = 'default' }) {
  // API থেকে আজকের attendance information নেয়।
  const today = useGetTodayAttendanceQuery()

  // Clock in এবং Clock out করার API functions নেয়*****************।
  const [clockIn, clockInState] = useClockInMutation()
  const [clockOut, clockOutState] = useClockOutMutation()

  // কোনো clock action চললে button disable রাখে*******************।
  const busy = clockInState.isLoading || clockOutState.isLoading

  // Employee-এর attendance record থাকলে সেটি নেয়।
  let record = null
  if (today.data) {
    record = today.data.attendance
  }

  // Employee-এর joining date এখনো না এলে সেটি নেয়।
  let startsOn = null
  if (today.data) {
    startsOn = today.data.startsOn
  }

  // আজকের holiday information থাকলে সেটি নেয়******************।
  let holiday = null
  if (today.data && today.data.holiday) {
    holiday = today.data.holiday
  }

  // ********** ATTENDANCE STATUS CHECK **********
  // Attendance record, joining date এবং holiday অনুযায়ী status ঠিক করে।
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

  // ********** CLOCK IN ACTION **********
  // Clock in সফল হলে recorded time দেখায়।
  // Error হলে message দেখায় এবং attendance data আবার load করে।
  async function handleClockIn() {
    try {
      const newRecord = await clockIn().unwrap()
      toast.success('Clocked in', { description: 'Recorded at ' + formatTime(newRecord.clockIn) + '.' })
    } catch (error) {
      toast.error('Attendance not updated', { description: normalizeError(error).message })
      today.refetch()
    }
  }

  // ********** CLOCK OUT ACTION **********
  // Clock out সফল হলে recorded time দেখায়।
  // Error হলে message দেখায় এবং attendance data আবার load করে।
  async function handleClockOut() {
    try {
      const newRecord = await clockOut().unwrap()
      toast.success('Clocked out', { description: 'Recorded at ' + formatTime(newRecord.clockOut) + '.' })
    } catch (error) {
      toast.error('Attendance not updated', { description: normalizeError(error).message })
      today.refetch()
    }
  }

  // ********** ATTENDANCE TIME FORMATTING **********
  // Record না থাকলে default হিসেবে dash দেখায়**************************।
  let clockInText = '—'
  let clockOutText = '—'
  let workedText = '—'

  // Record থাকলে clock-in, clock-out এবং worked time দেখায়*****************।
  if (record) {
    clockInText = formatTime(record.clockIn)
    clockOutText = formatTime(record.clockOut)
    workedText = formatMinutes(record.workedMinutes)
  }

  // Default attendance card-এর date এবং shift information তৈরি করে********************************।
  let dateText = 'Your attendance for today'

  if (today.data && holiday) {
    dateText = formatDate(today.data.workDate) + ' · Holiday'
  } else if (today.data) {
    dateText = formatDate(today.data.workDate) + ' (company working day)'
  }

  // Attendance record-এর সঙ্গে shift information থাকলে সেটিও যোগ করে।
  if (record && record.shift) {
    dateText = dateText + ' · ' + record.shift.name + ' ' + shiftTimeText(record.shift)
  }

  // ********** DASHBOARD WORKDAY DESIGN **********
  // variant workday হলে Dashboard-এর My Workday design দেখায়।
  if (variant === 'workday') {
    // Data load শেষ হয়েছে এবং কোনো error নেই কি না check করে।
    const loaded = !today.isLoading && !today.isError && Boolean(today.data)

    // ********** STATUS MESSAGE ************
    // Current attendance status অনুযায়ী employee-কে message দেখায়।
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

    // Attendance status অনুযায়ী badge তৈরি করে।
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

    // Clock in, Clock out এবং Worked time তিনটি card-এ দেখানোর data**********************।
    const metrics = [
      { label: 'Clock in', value: clockInText },
      { label: 'Clock out', value: clockOutText },
      { label: 'Worked', value: workedText },
    ]

    return (
      <div className="flex flex-1 flex-col">

        {/* ********** WORKDAY CARD HEADER ********** */}
        <div className="bg-primary px-5 py-4 text-primary-foreground sm:px-6">
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
            <CardTitle className="text-xl text-primary-foreground">{title}</CardTitle>
            {statusBadges ? <span className="flex flex-wrap gap-1.5">{statusBadges}</span> : null}
          </div>

          {/* Attendance status অনুযায়ী message দেখায়। */}
          <p className="mt-1.5 text-sm text-primary-foreground opacity-90">{statusText}</p>
        </div>

        {/* ********** WORKDAY CARD BODY ********** */}
        <div className="flex flex-1 flex-col gap-5 px-5 py-5 sm:px-6">

          {/* Employee-এর আজকের shift দেখায়। */}
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">Today's shift</p>
            <p className="mt-0.5 text-sm font-medium">{shift || '—'}</p>
          </div>

          {/* Data load হওয়ার সময় loading, error হলে error message দেখায়। */}
          {today.isLoading ? (
            <LoadingRows rows={2} className="p-0" />
          ) : today.isError ? (
            <ErrorState error={today.error} onRetry={today.refetch} className="py-4" />
          ) : (
            <>
              {/* Clock in, Clock out এবং Worked time দেখায়। */}
              <dl className="grid grid-cols-3 divide-x divide-[#D2D3CD] rounded-lg bg-[#F4F4F1] dark:divide-border/70 dark:bg-muted/45">
                {metrics.map((metric) => (
                  <div key={metric.label} className="min-w-0 px-3 py-3 first:pl-4 last:pr-4">
                    <dt className="text-[11px] font-medium text-muted-foreground">{metric.label}</dt>
                    <dd className="mt-0.5 truncate text-base font-semibold tabular-nums">{metric.value}</dd>
                  </div>
                ))}
              </dl>

              {/* ********** CLOCK ACTION BUTTONS ********** */}
              {/* Status অনুযায়ী Clock in অথবা Clock out button দেখায়। */}
              {status === 'not_started' || status === 'working' ? (
                <div className="flex flex-wrap items-center gap-3">

                  {/* এখনো clock in না করলে এই button দেখায়। */}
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

                  {/* Clock in করা থাকলে এই button দেখায়। */}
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

  // ********** DEFAULT ATTENDANCE CARD CONTENT **********
  // Dashboard workday variant না হলে সাধারণ attendance card-এর content তৈরি করে।
  let body

  if (today.isLoading) {
    body = <LoadingRows rows={2} className="flex-1 p-0" />
  } else if (today.isError) {
    body = <ErrorState error={today.error} onRetry={today.refetch} className="py-6" />
  } else {
    body = (
      <div className="flex flex-1 flex-wrap items-center justify-between gap-x-8 gap-y-5">

        {/* Attendance-এর time information দেখায়। */}
        <dl className="flex flex-wrap gap-x-8 gap-y-4">
          <Detail label="Clock in" value={clockInText} />
          <Detail label="Clock out" value={clockOutText} />
          <Detail label="Worked" value={workedText} />
          {shift ? <Detail label="Today's shift" value={shift} /> : null}
        </dl>

        {/* এখনো clock in না করলে button দেখায়। */}
        {status === 'not_started' ? (
          <Button size="lg" onClick={handleClockIn} disabled={busy}>
            {clockInState.isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <LogInIcon aria-hidden="true" />}
            Clock in
          </Button>
        ) : null}

        {/* Clock in করা থাকলে clock out button দেখায়। */}
        {status === 'working' ? (
          <Button size="lg" onClick={handleClockOut} disabled={busy}>
            {clockOutState.isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <LogOutIcon aria-hidden="true" />}
            Clock out
          </Button>
        ) : null}

        {/* Attendance complete হলে message দেখায়। */}
        {status === 'done' ? <p className="text-sm text-muted-foreground">You have finished today's attendance.</p> : null}

        {/* Holiday হলে clock in করার প্রয়োজন নেই, তাই message দেখায়। */}
        {status === 'holiday' ? <p className="text-sm text-muted-foreground">No clock-in needed on a holiday.</p> : null}
      </div>
    )
  }

  // ********** DEFAULT CARD HEADING **********
  // Card-এর title, date, attendance badge এবং holiday information তৈরি করে।
  const heading = (
    <div>
      <CardTitle>{title}</CardTitle>
      <CardDescription>{dateText}</CardDescription>

      {/* Attendance record থাকলে তার status badge দেখায়। */}
      {record ? (
        <div className="mt-2 flex flex-wrap gap-1">
          {record.status ? <DayStatusBadge status={record.status} /> : null}
          <AttendanceStatusBadge record={record} />
        </div>
      ) : null}

      {/* আজ holiday হলে holiday-এর নাম দেখায়। */}
      {holiday ? (
        <p className="mt-2 flex items-center gap-2 text-sm font-medium text-accent">
          <CalendarOffIcon className="size-4 shrink-0" aria-hidden="true" />
          Holiday: {holiday.name}
        </p>
      ) : null}

      {/* Employee এখনো clock in না করলে message দেখায়। */}
      {today.data && status === 'not_started' ? <p className="mt-2 text-sm text-muted-foreground">You have not clocked in today.</p> : null}

      {/* Joining date এখনো না এলে message দেখায়। */}
      {status === 'not_joined' ? <p className="mt-2 text-sm text-muted-foreground">Your attendance starts on {formatDate(startsOn)}.</p> : null}
    </div>
  )

  // ********** CARD DISPLAY **********
  // অন্য card-এর ভিতরে ব্যবহার করলে available width অনুযায়ী layout পরিবর্তন করে।
  if (embedded) {
    return (
      <div className="flex flex-col gap-5 @2xl:flex-row @2xl:items-center @2xl:gap-x-10">
        {heading}
        {body}
      </div>
    )
  }

  // Default অবস্থায় নিজের Card layout-এ attendance information দেখায়।
  return (
    <Card className="flex flex-col gap-5 p-5 md:flex-row md:flex-wrap md:items-center md:gap-x-10">
      {heading}
      {body}
    </Card>
  )
}
