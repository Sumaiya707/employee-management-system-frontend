// Every calendar day of one person in a payroll. HR ticks the days to decide and
// chooses: paid, or a confirmed absence (deducted). A day without attendance can
// also get the missing attendance record.
import { useState } from 'react'
import { toast } from 'sonner'
import { FormField } from '@/components/FormField'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/input'
import { AddAttendanceDialog } from '@/features/attendance/AddAttendanceDialog'
import { useSession } from '@/features/auth/useSession'
import { normalizeError } from '@/lib/apiError'
import { fieldA11y } from '@/lib/form'
import { WEEKDAY_SHORT, formatDate } from '@/lib/format'
import { DAY_STATUS, REVIEWABLE_DAYS } from './payrollLabels'
import { useChangePayrollRunMutation, useReviewPayrollDaysMutation } from './payrollApi'

// "2026-11-02" → "Mon"
function weekdayName(date) {
  return WEEKDAY_SHORT[new Date(date + 'T00:00:00.000Z').getUTCDay()]
}

export function DaysCard({ runId, line, canPrepare }) {
  const { can } = useSession()
  const [reviewDays, reviewState] = useReviewPayrollDaysMutation()
  const [changeRun] = useChangePayrollRunMutation()
  // The ticked dates.
  const [chosen, setChosen] = useState([])
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState(null)
  const [error, setError] = useState(null)
  // The date that gets a new attendance record, or null.
  const [addingDate, setAddingDate] = useState(null)

  // The dates HR decided before (they can be decided again).
  const decidedDates = []
  for (const review of line.dayReviews) {
    decidedDates.push(review.date)
  }

  // May HR decide this day? (The backend checks the same rule.)
  function canReview(day) {
    if (!canPrepare) {
      return false
    }
    if (REVIEWABLE_DAYS.includes(day.status)) {
      return true
    }
    return (day.status === 'reviewed_paid' || day.status === 'unpaid_leave') && decidedDates.includes(day.date)
  }

  // All open days, and whether a ticked day has a clock-in (then it cannot be an absence).
  const openDates = []
  // How many days have each status, e.g. { worked: 20, day_off: 8 }.
  const counts = {}
  let hasClockIn = false
  for (const day of line.days) {
    counts[day.status] = (counts[day.status] || 0) + 1
    if (DAY_STATUS[day.status].open && canReview(day)) {
      openDates.push(day.date)
    }
    if (day.status === 'incomplete' && chosen.includes(day.date)) {
      hasClockIn = true
    }
  }

  function toggle(date) {
    if (chosen.includes(date)) {
      setChosen(chosen.filter((item) => item !== date))
    } else {
      setChosen([...chosen, date])
    }
  }

  // decision: "paid" or "deduct"
  async function decide(decision) {
    setError(null)
    if (reason.trim().length < 3) {
      setReasonError('Write the reason (at least 3 characters)')
      return
    }
    try {
      await reviewDays({ runId: runId, lineId: line.id, body: { dates: chosen, decision: decision, reason: reason.trim() } }).unwrap()
      toast.success('Decision saved')
      setChosen([])
      setReason('')
    } catch (problem) {
      const info = normalizeError(problem)
      setError(info.fieldErrors.dates || info.fieldErrors.reason || info.message)
    }
  }

  // After adding attendance, the payroll is calculated again.
  async function handleAttendanceAdded() {
    try {
      await changeRun({ runId: runId, action: 'recalculate' }).unwrap()
    } catch (problem) {
      toast.error('Payroll not calculated again', { description: normalizeError(problem).message })
    }
  }

  let description = 'How each day was counted.'
  if (canPrepare) {
    description = 'Yellow days must be solved: correct the attendance, or tick the days and decide. Nothing is deducted until you confirm the absence.'
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Days of the month</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        {openDates.length > 1 ? (
          <Button variant="outline" size="sm" onClick={() => setChosen(openDates)}>
            Tick all open days ({openDates.length})
          </Button>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {line.days.length === 0 ? <p className="text-sm text-muted-foreground">No days are counted yet.</p> : null}
        {line.days.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {Object.keys(counts).map((status) => (
              <Badge key={status} variant={DAY_STATUS[status].variant}>
                {DAY_STATUS[status].label}: {counts[status]}
              </Badge>
            ))}
          </div>
        ) : null}
        <ul className="grid gap-2 md:grid-cols-2 2xl:grid-cols-3">
          {line.days.map((day) => {
            const boxId = 'day-' + day.date
            const reviewable = canReview(day)
            return (
              <li key={day.date} className="flex min-h-11 items-center gap-2.5 rounded-md border px-3 py-1.5 text-sm">
                {reviewable ? (
                  <input id={boxId} type="checkbox" className="size-4 shrink-0 accent-accent" checked={chosen.includes(day.date)} onChange={() => toggle(day.date)} />
                ) : null}
                <label htmlFor={reviewable ? boxId : undefined} className="min-w-0 flex-1 tabular-nums">
                  <span className="text-muted-foreground">{weekdayName(day.date)}</span> {formatDate(day.date)}
                </label>
                {canPrepare && can('attendance:manage') && day.status === 'no_attendance' ? (
                  <Button variant="link" size="sm" className="text-xs" onClick={() => setAddingDate(day.date)}>
                    Add
                    <span className="sr-only"> attendance on {formatDate(day.date)}</span>
                  </Button>
                ) : null}
                <Badge variant={DAY_STATUS[day.status].variant}>{DAY_STATUS[day.status].label}</Badge>
              </li>
            )
          })}
        </ul>

        {chosen.length > 0 ? (
          <div className="flex flex-col gap-3 rounded-md border bg-muted/30 p-4">
            <p className="text-sm font-medium">{chosen.length === 1 ? '1 day ticked' : chosen.length + ' days ticked'}</p>
            {error ? <Alert variant="danger">{error}</Alert> : null}
            <FormField id="day-reason" label="Reason" error={reasonError} required>
              <Textarea
                rows={2}
                maxLength={300}
                placeholder="e.g. Worked outside the office, confirmed by the manager"
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value)
                  setReasonError(null)
                }}
                {...fieldA11y('day-reason', reasonError)}
              />
            </FormField>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => decide('paid')} disabled={reviewState.isLoading}>
                Count as paid
              </Button>
              <Button variant="destructive-outline" onClick={() => decide('deduct')} disabled={reviewState.isLoading || hasClockIn}>
                Confirm absence (deduct)
              </Button>
              <Button variant="ghost" onClick={() => setChosen([])} disabled={reviewState.isLoading}>
                Cancel
              </Button>
            </div>
            {hasClockIn ? <p className="text-xs text-muted-foreground">A ticked day has a clock-in, so it cannot be an absence.</p> : null}
          </div>
        ) : null}
      </CardContent>

      <AddAttendanceDialog
        employee={addingDate ? { id: line.employeeId, name: line.employeeName } : null}
        date={addingDate}
        onClose={() => setAddingDate(null)}
        onAdded={handleAttendanceAdded}
      />
    </Card>
  )
}
