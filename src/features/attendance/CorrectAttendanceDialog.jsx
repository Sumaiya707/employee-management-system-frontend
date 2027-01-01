// এই ফাইল HR-কে employee-এর আগের attendance record-এর Clock-in, Clock-out এবং Reason correction করতে দেয়।
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2Icon } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { FormField } from '@/components/FormField'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { applyFieldErrors, normalizeError } from '@/lib/apiError'
import { COMPANY_TIME_ZONE, dateTextOf } from '@/lib/calendarDates'
import { formatDate, formatDateTime, fullName, toDateTimeInput } from '@/lib/format'
import { fieldA11y } from '@/lib/form'
import { useCorrectAttendanceMutation } from './attendanceApi'

// **************** ATTENDANCE VALIDATION ********************
// Clock-in, Clock-out এবং correction note ঠিক আছে কি না check করে*************।
const schema = z
  .object({
    clockIn: z.string().min(1, 'Clock-in is required'),
    clockOut: z.string(),
    note: z.string().trim().min(3, 'A correction note is required (at least 3 characters)').max(300, 'Note must be at most 300 characters'),
  })

  // Clock-out দেওয়া থাকলে সেটি Clock-in-এর পরে হতে হবে*************।
  .refine((data) => !data.clockOut || new Date(data.clockOut) > new Date(data.clockIn), {
    path: ['clockOut'],
    message: 'Clock-out must be after clock-in',
  })

  // Clock-in এবং Clock-out company time zone অনুযায়ী একই দিনে হতে হবে।*****************
  .refine(
    (data) => {
      if (!data.clockIn || !data.clockOut) return true

      const clockIn = new Date(data.clockIn)
      const clockOut = new Date(data.clockOut)

      // Invalid date হলে পরের validation handle করবে।
      if (Number.isNaN(clockIn.getTime()) || Number.isNaN(clockOut.getTime())) return true
      if (clockOut.getTime() <= clockIn.getTime()) return true

      return dateTextOf(clockIn, COMPANY_TIME_ZONE) === dateTextOf(clockOut, COMPANY_TIME_ZONE)
    },
    {
      path: ['clockOut'],
      message: 'Clock-out must be on the same calendar day as clock-in (company time zone)',
    },
  )

// ********** CORRECTION FORM *****************
// Existing attendance record-এর time এবং correction reason নেয়।
function CorrectionForm({ record, onDone, onCancel }) {
  // Backend-এ attendance correction করার API function নেয়।
  const [correct] = useCorrectAttendanceMutation()

  // Form-এর general error message রাখে।
  const [formError, setFormError] = useState(null)

  // React Hook Form দিয়ে input এবং validation manage করে।
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, dirtyFields, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),

    // আগের attendance record-এর time input-এ বসিয়ে দেয়।
    defaultValues: {
      clockIn: toDateTimeInput(record.clockIn),
      clockOut: toDateTimeInput(record.clockOut),
      note: '',
    },
  })

  // ********** SUBMIT CORRECTION **********
  // HR Save correction চাপলে এই function কাজ করে*****************।
  async function onSubmit(values) {
    setFormError(null)

    // HR যে Note লিখেছে, সেটি changes object-এ রাখে।
    const changes = { note: values.note }

    // Clock-in পরিবর্তন করলে নতুন time UTC format-এ পাঠায়***************।
    if (dirtyFields.clockIn) changes.clockIn = new Date(values.clockIn).toISOString()

    // Clock-out পরিবর্তন করলে নতুন time পাঠায়।
    // Clock-out empty রাখলে null পাঠায়, যাতে record reopen করা যায়।
    if (dirtyFields.clockOut) changes.clockOut = values.clockOut ? new Date(values.clockOut).toISOString() : null

    // Clock-in বা Clock-out কোনোটাই পরিবর্তন না করলে save বন্ধ করে*******************।
    if (!('clockIn' in changes) && !('clockOut' in changes)) {
      setFormError('Change the clock-in or clock-out time to correct this record.')
      return
    }

    // ********** SEND CORRECTION TO BACKEND **********
    try {
      // Attendance ID এবং পরিবর্তিত information backend-এ পাঠায়।
      await correct({
        id: record.id,
        changes: changes,
      }).unwrap()

      // Correction সফল হলে message দেখায়।
      toast.success('Attendance corrected')

      // Parent component-কে জানিয়ে dialog বন্ধ করে।
      onDone()
    } catch (error) {
      // Backend থেকে পাওয়া error process করে।
      const problem = normalizeError(error)

      // যে input-এ error হয়েছে, সেখানে error message দেখায়।
      const shown = applyFieldErrors(
        problem.fieldErrors,
        setError,
        ['clockIn', 'clockOut', 'note'],
      )

      // কোনো নির্দিষ্ট field-এর error না থাকলে উপরে দেখায়।
      if (!shown) setFormError(problem.message)
    }
  }

  // ********** CORRECTION FORM UI ***********************
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">

      {/* Employee name এবং attendance date দেখায়******************। */}
      <DialogHeader>
        <DialogTitle>Correct attendance</DialogTitle>
        <DialogDescription>
          {fullName(record.employee)} · {formatDate(record.workDate)}. Times are in your local time zone. Clock-in must stay on this working day; clock-out must be on the same calendar day as clock-in (company time zone).
        </DialogDescription>
      </DialogHeader>

      <DialogBody className="flex min-h-0 flex-1 flex-col gap-4">

        {/* General error থাকলে form-এর উপরে দেখায়। */}
        {formError ? <Alert variant="danger">{formError}</Alert> : null}

        {/* ********** CLOCK-IN AND CLOCK-OUT INPUTS ********** */}
        <div className="grid gap-4 sm:grid-cols-2">

          {/* Employee-এর আগের Clock-in time edit করার সুযোগ দেয়***********। */}
          <FormField
            id="clockIn"
            label="Clock in"
            error={errors.clockIn && errors.clockIn.message}
            required
          >
            <Input
              type="datetime-local"
              {...fieldA11y('clockIn', errors.clockIn)}
              {...register('clockIn')}
            />
          </FormField>

          {/* Employee-এর Clock-out time edit বা empty রাখার সুযোগ দেয়***************। */}
          <FormField
            id="clockOut"
            label="Clock out"
            error={errors.clockOut && errors.clockOut.message}
            hint="Leave empty to reopen the record"
          >
            <Input
              type="datetime-local"
              {...fieldA11y('clockOut', errors.clockOut, 'hint')}
              {...register('clockOut')}
            />
          </FormField>
        </div>

        {/* ********** CORRECTION REASON ********** */}
        {/* HR কেন attendance correction করছে সেই কারণ লিখে। */}
        <FormField
          id="note"
          label="Reason for the correction"
          error={errors.note && errors.note.message}
          required
        >
          <Textarea
            rows={3}
            maxLength={300}
            placeholder="e.g. Forgot to clock out"
            {...fieldA11y('note', errors.note)}
            {...register('note')}
          />
        </FormField>

        {/* ********** EARLIER CORRECTION HISTORY ********** */}
        {/* আগে কে, কখন এবং কেন attendance correction করেছে তা দেখায়। */}
        {record.corrections && record.corrections.length > 0 ? (
          <div className="flex flex-col gap-2 border-t pt-3">

            <p className="text-sm font-medium">Earlier changes</p>

            {/* প্রতিটি আগের correction-এর information দেখায়। */}
            {record.corrections.map((correction) => (
              <p key={correction.at} className="text-[13px] text-muted-foreground">

                {/* কে correction করেছে, কখন করেছে এবং কী reason দিয়েছে। */}
                {correction.kind === 'added' ? 'Added' : 'Corrected'} by {correction.by} · {formatDateTime(correction.at)}: “{correction.note}”

                {/* আগের corrected time দেখায়। */}
                {correction.kind === 'corrected' ? (
                  <span className="block text-xs">
                    Before: in {formatDateTime(correction.oldClockIn)}, out {formatDateTime(correction.oldClockOut)}
                  </span>
                ) : null}
              </p>
            ))}
          </div>
        ) : null}
      </DialogBody>

      {/* ********** DIALOG ACTION BUTTONS ********** */}
      <DialogFooter>

        {/* Cancel করলে কোনো correction save না করে dialog বন্ধ করে। */}
        <Button
          variant="outline"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </Button>

        {/* Correction backend-এ পাঠায়****************। */}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <Loader2Icon className="animate-spin" aria-hidden="true" />
          ) : null}
          Save correction
        </Button>
      </DialogFooter>
    </form>
  )
}

// ********** CORRECT ATTENDANCE DIALOG **********
// Selected attendance record থাকলে correction dialog open করে।
export function CorrectAttendanceDialog({ record, onOpenChange }) {
  return (
    <Dialog
      open={Boolean(record)}
      onOpenChange={onOpenChange}
    >
      <DialogContent>

        {/* Record থাকলেই correction form দেখায়। */}
        {record ? (
          <CorrectionForm
            key={record.id}
            record={record}
            onDone={() => onOpenChange(false)}
            onCancel={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
