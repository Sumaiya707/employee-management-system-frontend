// Main purpose: Dialog for HR to add a missing past attendance record.
// HR adds the attendance of a past day that has no record (POST /api/attendance).
//   employee  { id, name }, or null (dialog closed)
//   date      the day, "YYYY-MM-DD"
import { Loader2Icon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormField } from '@/components/FormField'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { normalizeError } from '@/lib/apiError'
import { COMPANY_TIME_ZONE, dateTextOf } from '@/lib/calendarDates'
import { fieldA11y } from '@/lib/form'
import { formatDate } from '@/lib/format'
import { useAddAttendanceMutation } from './attendanceApi'

// Form that validates and submits one missing attendance record.
function AddForm({ employee, date, onClose, onAdded }) {
  const [addAttendance, addState] = useAddAttendanceMutation()
  // Both times start empty: HR types the real times.
  const [clockIn, setClockIn] = useState('')
  const [clockOut, setClockOut] = useState('')
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState({})

  // Validate the form and send the new attendance record.
  async function submit(event) {
    event.preventDefault()
    const found = {}
    if (clockIn === '') {
      found.clockIn = 'Clock-in is required'
    }
    if (clockOut === '') {
      found.clockOut = 'Clock-out is required'
    } else if (clockIn !== '') {
      if (clockOut <= clockIn) {
        found.clockOut = 'Clock-out must be after clock-in'
      } else if (dateTextOf(new Date(clockIn), COMPANY_TIME_ZONE) !== dateTextOf(new Date(clockOut), COMPANY_TIME_ZONE)) {
        found.clockOut = 'Clock-out must be on the same calendar day as clock-in (company time zone)'
      }
    }
    if (note.trim().length < 3) {
      found.note = 'Write the reason (at least 3 characters)'
    }
    setErrors(found)
    if (Object.keys(found).length > 0) {
      return
    }
    try {
      // The inputs are in this browser's time zone; toISOString() sends the exact moment.
      await addAttendance({
        employeeId: employee.id,
        workDate: date,
        clockIn: new Date(clockIn).toISOString(),
        clockOut: new Date(clockOut).toISOString(),
        note: note.trim(),
      }).unwrap()
      toast.success('Attendance added')
      onClose()
      if (onAdded) {
        onAdded()
      }
    } catch (problem) {
      const info = normalizeError(problem)
      // workDate has no box in this form, so its message is shown at the top.
      setErrors({ ...info.fieldErrors, form: info.fieldErrors.workDate || info.message })
    }
  }

  // The inputs start on the right day.
  const dayStart = date + 'T00:00'

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogHeader>
        <DialogTitle>Add attendance</DialogTitle>
        <DialogDescription>
          {employee.name} · {formatDate(date)}. Use the real times; they are in your local time zone. Clock-out must be on the same calendar day as clock-in (company time zone).
        </DialogDescription>
      </DialogHeader>
      <DialogBody className="flex min-h-0 flex-1 flex-col gap-4">
        {errors.form ? <Alert variant="danger">{errors.form}</Alert> : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="add-clock-in" label="Clock in" error={errors.clockIn} required>
            <Input type="datetime-local" min={dayStart} value={clockIn} onChange={(event) => setClockIn(event.target.value)} {...fieldA11y('add-clock-in', errors.clockIn)} />
          </FormField>
          <FormField id="add-clock-out" label="Clock out" error={errors.clockOut} required>
            <Input type="datetime-local" min={dayStart} value={clockOut} onChange={(event) => setClockOut(event.target.value)} {...fieldA11y('add-clock-out', errors.clockOut)} />
          </FormField>
        </div>
        <FormField id="add-note" label="Reason" error={errors.note} required>
          <Textarea
            rows={3}
            maxLength={300}
            placeholder="e.g. Forgot to clock in, confirmed by the manager"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            {...fieldA11y('add-note', errors.note)}
          />
        </FormField>
      </DialogBody>
      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={addState.isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={addState.isLoading}>
          {addState.isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
          Add attendance
        </Button>
      </DialogFooter>
    </form>
  )
}

export function AddAttendanceDialog({ employee, date, onClose, onAdded }) {
  return (
    <Dialog open={employee !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>{employee ? <AddForm key={employee.id + date} employee={employee} date={date} onClose={onClose} onAdded={onAdded} /> : null}</DialogContent>
    </Dialog>
  )
}
