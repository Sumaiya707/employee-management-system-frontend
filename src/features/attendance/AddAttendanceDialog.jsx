
// এই ফাইল HR-কে কোনো employee-এর missing past attendance record manually add করতে দেয়।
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

// **************** ATTENDANCE FORM ********************
// Employee-এর missing attendance information নেওয়ার form।
function AddForm({ employee, date, onClose, onAdded }) {
  // Backend-এ নতুন attendance পাঠানোর API function নেয়।
  const [addAttendance, addState] = useAddAttendanceMutation()

  // HR-এর দেওয়া clock-in, clock-out এবং reason input-এর value রাখে।
  const [clockIn, setClockIn] = useState('')
  const [clockOut, setClockOut] = useState('')
  const [note, setNote] = useState('')

  // Form-এর validation error রাখে।
  const [errors, setErrors] = useState({})

  // ********** FORM VALIDATION AND SUBMISSION **********
  // Form check করে valid হলে নতুন attendance record backend-এ পাঠায়।
  async function submit(event) {
    event.preventDefault()

    // Validation error রাখার জন্য empty object তৈরি করে।
    const found = {}

    // Clock-in time দেওয়া হয়েছে কি না check করে*********************************।
    if (clockIn === '') {
      found.clockIn = 'Clock-in is required'
    }

    // Clock-out time দেওয়া হয়েছে কি না check করে।********************************
    if (clockOut === '') {
      found.clockOut = 'Clock-out is required'
    } else if (clockIn !== '') {

      // Clock-out time অবশ্যই clock-in time-এর পরে হতে হবে*************************।
      if (clockOut <= clockIn) {
        found.clockOut = 'Clock-out must be after clock-in'

      // Clock-in এবং clock-out company time zone অনুযায়ী একই দিনে হতে হবে**************************।
      } else if (dateTextOf(new Date(clockIn), COMPANY_TIME_ZONE) !== dateTextOf(new Date(clockOut), COMPANY_TIME_ZONE)) {
        found.clockOut = 'Clock-out must be on the same calendar day as clock-in (company time zone)'
      }
    }

    // Reason কমপক্ষে ৩ character হতে হবে*******************************।
    if (note.trim().length < 3) {
      found.note = 'Write the reason (at least 3 characters)'
    }

    // পাওয়া validation error state-এ রাখে।
    setErrors(found)

    // কোনো validation error থাকলে form submit বন্ধ করে।
    if (Object.keys(found).length > 0) {
      return
    }

    // ********** SEND ATTENDANCE TO BACKEND **************
    try {
      // Input-এর time browser-এর local time zone-এ নেওয়া হয়।
      // toISOString() সেটিকে standard UTC format-এ পাঠায়।
      await addAttendance({
        employeeId: employee.id,
        workDate: date,
        clockIn: new Date(clockIn).toISOString(),
        clockOut: new Date(clockOut).toISOString(),
        note: note.trim(),
      }).unwrap()

      // Attendance successfully add হলে success message দেখায়।
      toast.success('Attendance added')

      // Dialog বন্ধ করে।
      onClose()

      // Attendance add হওয়ার পর parent component-কে জানায়।
      if (onAdded) {
        onAdded()
      }
    } catch (problem) {
      // Backend থেকে পাওয়া error সহজভাবে process করে।
      const info = normalizeError(problem)

      // Form-এ workDate input নেই, তাই date-related error উপরে দেখায়।
      setErrors({ ...info.fieldErrors, form: info.fieldErrors.workDate || info.message })
    }
  }

  // Date picker-এর minimum time হিসেবে selected দিনের শুরু রাখে*******************।
  const dayStart = date + 'T00:00'

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">

      {/* ********** DIALOG HEADER ********** */}
      {/* Employee name এবং selected attendance date দেখায়। */}
      <DialogHeader>
        <DialogTitle>Add attendance</DialogTitle>
        <DialogDescription>
          {employee.name} · {formatDate(date)}. Use the real times; they are in your local time zone. Clock-out must be on the same calendar day as clock-in (company time zone).
        </DialogDescription>
      </DialogHeader>

      {/* ********** ATTENDANCE INPUT FIELDS ********** */}
      <DialogBody className="flex min-h-0 flex-1 flex-col gap-4">

        {/* Backend বা form validation error থাকলে উপরে দেখায়। */}
        {errors.form ? <Alert variant="danger">{errors.form}</Alert> : null}

        <div className="grid gap-4 sm:grid-cols-2">

          {/* Employee-এর clock-in date এবং time নেয়***********। */}
          <FormField id="add-clock-in" label="Clock in" error={errors.clockIn} required>
            <Input
              type="datetime-local"
              min={dayStart}
              value={clockIn}
              onChange={(event) => setClockIn(event.target.value)}
              {...fieldA11y('add-clock-in', errors.clockIn)}
            />
          </FormField>

          {/* Employee-এর clock-out date এবং time নেয়************। */}
          <FormField id="add-clock-out" label="Clock out" error={errors.clockOut} required>
            <Input
              type="datetime-local"
              min={dayStart}
              value={clockOut}
              onChange={(event) => setClockOut(event.target.value)}
              {...fieldA11y('add-clock-out', errors.clockOut)}
            />
          </FormField>
        </div>

        {/* কেন attendance manually add করা হচ্ছে সেই reason নেয়*********। */}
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

      {/* ********** DIALOG ACTION BUTTONS ********** */}
      <DialogFooter>

        {/* Cancel করলে dialog বন্ধ করে। */}
        <Button variant="outline" onClick={onClose} disabled={addState.isLoading}>
          Cancel
        </Button>

        {/* Form submit করে attendance add করে। */}
        <Button type="submit" disabled={addState.isLoading}>
          {addState.isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
          Add attendance
        </Button>
      </DialogFooter>
    </form>
  )
}

// ********** ADD ATTENDANCE DIALOG **********
// Employee select করা থাকলে dialog open করে এবং employee/date অনুযায়ী form দেখায়।
export function AddAttendanceDialog({ employee, date, onClose, onAdded }) {
  return (
    <Dialog open={employee !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        {employee ? (
          <AddForm
            key={employee.id + date}
            employee={employee}
            date={date}
            onClose={onClose}
            onAdded={onAdded}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
