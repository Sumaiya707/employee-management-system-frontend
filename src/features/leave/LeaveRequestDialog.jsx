// Main purpose: Let an employee submit a new leave request with optional supporting documents.
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2Icon, PaperclipIcon, XIcon } from 'lucide-react'
import { useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { FormField } from '@/components/FormField'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input, NativeSelect, Textarea } from '@/components/ui/input'
import { useListActiveLeaveTypesQuery } from '@/features/leaveTypes/leaveTypesApi'
import { useGetWorkCalendarQuery } from '@/features/workCalendar/workCalendarApi'
import { applyFieldErrors, normalizeError } from '@/lib/apiError'
import { allowanceText, balanceText, countDays, countWorkingDays, paidText } from '@/lib/format'
import { fieldA11y } from '@/lib/form'
import { requiredDate } from '@/lib/validation'
import { useAddLeaveDocumentMutation, useGetLeaveBalancesQuery, useSubmitLeaveMutation } from './leaveApi'
import { DOCUMENT_ACCEPT, MAX_DOCUMENTS, documentProblem, fileSizeText } from './leaveDocuments'

// Same rules as the backend's createLeaveSchema (the backend also checks the
// 60-day limit, the allowed date window, the leave type and overlaps).
const schema = z
  .object({
    leaveType: z.string().min(1, 'Select a leave type'),
    startDate: requiredDate('Start date'),
    endDate: requiredDate('End date'),
    reason: z.string().trim().min(3, 'Reason is required (at least 3 characters)').max(500, 'Reason must be at most 500 characters'),
  })
  .refine((data) => !data.startDate || !data.endDate || data.startDate <= data.endDate, {
    path: ['endDate'],
    message: 'End date must be on or after the start date',
  })
  .refine((data) => (countDays(data.startDate, data.endDate) || 0) <= 60, { path: ['endDate'], message: 'A request can cover at most 60 days' })

// The code of Sick Leave: the only leave type that may be sent above the balance (HR reviews it).
const SICK_LEAVE_CODE = 'sick_leave'

// Form for choosing dates, leave type, reason, and optional documents.
function RequestForm({ onDone, onCancel }) {
  const [submitLeave] = useSubmitLeaveMutation()
  const [addLeaveDocument] = useAddLeaveDocumentMutation()
  // The supporting documents chosen so far (at most 2), sent after the request is saved.
  const [files, setFiles] = useState([])
  const [fileError, setFileError] = useState(null)
  // The hidden file picker; the "Attach document" button opens it.
  const fileInputRef = useRef(null)
  // The active leave types and the work calendar, both from the backend.
  const leaveTypes = useListActiveLeaveTypesQuery()
  const calendar = useGetWorkCalendarQuery()
  const [formError, setFormError] = useState(null)
  // Sick leave above the balance: the employee ticked "send it to HR for review".
  const [sendForReview, setSendForReview] = useState(false)
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { leaveType: '', startDate: '', endDate: '', reason: '' } })
  // useWatch gives the CURRENT values of these fields, and the form is drawn again
  // every time one of them changes. We need them to show the chosen leave type's
  // details and the number of working days while the employee fills in the form.
  const [leaveTypeCode, startDate, endDate] = useWatch({ control, name: ['leaveType', 'startDate', 'endDate'] })

  // The year of the leave: the year of the first day ("2026-12-30" -> 2026),
  // or this year while no first day is chosen yet.
  let leaveYear = new Date().getFullYear()
  if (startDate) {
    leaveYear = Number(startDate.slice(0, 4))
  }
  // Your own leave balances in that year (the backend always gives your own).
  const balances = useGetLeaveBalancesQuery({ year: leaveYear })

  // Leave can be requested only after the work calendar has been set up.
  // calendar.data is empty (undefined) while the calendar is still loading.
  const calendarReady = Boolean(calendar.data && calendar.data.configured)

  // The leave types for the dropdown. While they are still loading there are none yet.
  let leaveTypeList = []
  if (leaveTypes.data) {
    leaveTypeList = leaveTypes.data
  }

  // The leave type chosen in the dropdown, to show its payment type and allowance.
  // The dropdown gives us only the code, so we look for the leave type with that code.
  let chosenType = null
  for (const leaveType of leaveTypeList) {
    if (leaveType.code === leaveTypeCode) {
      chosenType = leaveType
    }
  }

  // The text under the dates, e.g. "Total: 3 working days (weekend days and holidays are not counted)."
  // requestedDays stays null until both dates are chosen.
  let totalText = 'Choose the first and last day of your leave.'
  let requestedDays = null
  if (calendarReady) {
    // countWorkingDays needs only the holiday DATES, so we copy them into a simple list.
    // Only MY holidays: the backend marks them with appliesToMe (everyone holidays and
    // those of my religion), using the same rule it uses to count the days when I submit.
    const holidayDates = []
    for (const holiday of calendar.data.holidays) {
      if (holiday.appliesToMe) {
        holidayDates.push(holiday.date)
      }
    }
    requestedDays = countWorkingDays(startDate, endDate, calendar.data.weekendDays, holidayDates)
    if (requestedDays !== null) {
      let dayWord = ' working days'
      if (requestedDays === 1) {
        dayWord = ' working day'
      }
      totalText = 'Total: ' + requestedDays + dayWord + ' (weekend days and holidays are not counted).'
    }
  }

  // The balance of the chosen leave type in that year, found by its code.
  let chosenBalance = null
  if (chosenType && balances.data) {
    for (const row of balances.data.balances) {
      if (row.code === chosenType.code) {
        chosenBalance = row
      }
    }
  }

  // The balance line under the leave type, e.g. "Balance in 2026: 3 of 10 working days available (5 used, 2 pending)".
  let balanceLine = null
  if (chosenBalance) {
    if (chosenBalance.allowanceRule === 'once_per_employment') {
      balanceLine = 'Balance for your whole employment: ' + balanceText(chosenBalance)
    } else {
      balanceLine = 'Balance in ' + leaveYear + ': ' + balanceText(chosenBalance)
    }
  }

  // Does the request cover two calendar years? ("2026" is not "2027")
  let crossesYears = false
  if (startDate && endDate && startDate.slice(0, 4) !== endDate.slice(0, 4)) {
    crossesYears = true
  }

  // A reason why this request cannot be sent, or null when it can be sent.
  // These are the same rules the backend checks again when the request arrives:
  //   1. a "per year" leave type cannot cross from one year into the next
  //   2. the request cannot need more days than are still available
  //      (pending requests already reserve their days)
  //      Exception: sick leave may be sent to HR for review (isSickExcess).
  let balanceProblem = null
  let isSickExcess = false
  if (chosenType && chosenType.allowanceRule === 'per_year' && crossesYears) {
    balanceProblem = chosenType.name + ' is counted per calendar year. Please send one request ending on 31 December and another starting on 1 January.'
  } else if (chosenBalance && chosenBalance.remainingDays !== null && requestedDays !== null) {
    if (requestedDays > chosenBalance.remainingDays) {
      // A negative balance (after the allowance was lowered) means 0 days are available.
      let availableDays = chosenBalance.remainingDays
      if (availableDays < 0) {
        availableDays = 0
      }
      isSickExcess = chosenType.code === SICK_LEAVE_CODE
      balanceProblem =
        'This request needs ' + requestedDays + ' working day(s), but only ' + availableDays + ' ' + chosenType.name + ' day(s) are available, so it cannot be submitted.'
    }
  }

  // With the tick, sick leave above the balance can be sent.
  if (isSickExcess && sendForReview) {
    balanceProblem = null
  }

  // Adds the files chosen in the file picker to the list (checked first).
  function handleFilesChosen(event) {
    const chosen = Array.from(event.target.files)
    // Empty the picker, so choosing the same file again also works.
    event.target.value = ''
    setFileError(null)

    // Check each chosen file and keep it only if it is valid and under the limit.
    const list = files.slice()
    for (const file of chosen) {
      const problem = documentProblem(file)
      if (problem) {
        setFileError(problem)
      } else if (list.length >= MAX_DOCUMENTS) {
        setFileError('You can attach at most ' + MAX_DOCUMENTS + ' documents.')
      } else {
        list.push(file)
      }
    }
    setFiles(list)
  }

  // Removes one chosen file (before submitting).
  function removeFile(index) {
    const list = files.slice()
    list.splice(index, 1)
    setFiles(list)
    setFileError(null)
  }

  // One Submit for everything: first the leave request is saved (the existing
  // POST /api/leaves), then each chosen document is uploaded to it.
  async function onSubmit(values) {
    setFormError(null)
    let leave
    try {
      leave = await submitLeave({ ...values, reason: values.reason.trim(), isExcess: isSickExcess && sendForReview }).unwrap()
    } catch (error) {
      const problem = normalizeError(error)
      const shown = applyFieldErrors(problem.fieldErrors, setError, ['leaveType', 'startDate', 'endDate', 'reason'])
      if (!shown) setFormError(problem.message)
      return
    }

    // The request is saved. A document that fails does not undo it: the employee
    // can attach it again from the request details while it is pending.
    const failed = []
    for (const file of files) {
      try {
        await addLeaveDocument({ leaveId: leave.id, file: file }).unwrap()
      } catch (error) {
        failed.push(file.name + ' (' + normalizeError(error).message + ')')
      }
    }
    if (failed.length > 0) {
      toast.warning('Leave request submitted, but a document was not uploaded', {
        description: failed.join('; ') + '. You can attach it from the request details.',
      })
    } else {
      toast.success('Leave request submitted', { description: 'It is now waiting for review.' })
    }
    onDone()
  }

  // The list has loaded, but the Super Admin has not created any active leave type yet.
  const noLeaveTypes = Boolean(leaveTypes.data && leaveTypes.data.length === 0)
  // The Submit button works only when the calendar is set up, leave types exist
  // AND there is no balance problem. (The backend checks the same things again.)
  const canSubmit = calendarReady && !noLeaveTypes && balanceProblem === null

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogHeader>
        <DialogTitle>Request leave</DialogTitle>
        <DialogDescription>Your request is sent to HR for a decision.</DialogDescription>
      </DialogHeader>
      <DialogBody className="flex min-h-0 flex-1 flex-col gap-4">
        {formError ? <Alert variant="danger">{formError}</Alert> : null}
        {calendar.data && !calendar.data.configured ? (
          <Alert variant="warning">Leave requests are not open yet: the work calendar has not been set up. Please contact your administrator.</Alert>
        ) : null}
        {noLeaveTypes ? <Alert variant="warning">No leave types are available yet. Please contact your administrator.</Alert> : null}
        {leaveTypes.isError || calendar.isError ? <Alert variant="danger">The leave settings could not be loaded. Please try again.</Alert> : null}

        <FormField id="leaveType" label="Leave type" error={errors.leaveType && errors.leaveType.message} required>
          <NativeSelect {...fieldA11y('leaveType', errors.leaveType)} {...register('leaveType')}>
            <option value="">{leaveTypes.isLoading ? 'Loading leave types…' : 'Select…'}</option>
            {/* One <option> for each leave type. The value sent to the backend is the
                leave type's code; the employee sees its name. */}
            {leaveTypeList.map((leaveType) => (
              <option key={leaveType.code} value={leaveType.code}>
                {leaveType.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        {chosenType ? (
          <p className="-mt-2 text-[13px] text-muted-foreground">
            <span className="font-medium text-foreground">{paidText(chosenType.isPaid)}</span> · Allowance: {allowanceText(chosenType)}
            {chosenType.description ? ' · ' + chosenType.description : ''}
          </p>
        ) : null}
        {balanceLine ? <p className="-mt-2 text-[13px] text-muted-foreground">{balanceLine}</p> : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="startDate" label="First day" error={errors.startDate && errors.startDate.message} required>
            <Input type="date" {...fieldA11y('startDate', errors.startDate)} {...register('startDate')} />
          </FormField>
          <FormField id="endDate" label="Last day" error={errors.endDate && errors.endDate.message} required>
            <Input type="date" {...fieldA11y('endDate', errors.endDate)} {...register('endDate')} />
          </FormField>
        </div>
        <p className="text-[13px] text-muted-foreground" aria-live="polite">
          {totalText}
        </p>
        {balanceProblem ? <Alert variant="danger">{balanceProblem}</Alert> : null}
        {isSickExcess ? (
          <label className="flex items-start gap-2.5 rounded-md border p-3 text-sm">
            <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-accent" checked={sendForReview} onChange={(event) => setSendForReview(event.target.checked)} />
            <span>
              Send it to HR for review anyway
              <span className="block text-xs text-muted-foreground">
                HR may use another paid leave if you agree, approve the extra days as unpaid leave, or reject the request. Attach a medical certificate if you
                have one.
              </span>
            </span>
          </label>
        ) : null}
        <FormField id="reason" label="Reason" error={errors.reason && errors.reason.message} required>
          <Textarea rows={3} maxLength={500} {...fieldA11y('reason', errors.reason)} {...register('reason')} />
        </FormField>

        {/* Optional supporting documents (for example a medical certificate). */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium">Supporting documents (optional)</p>
              <p className="text-xs text-muted-foreground">PDF, JPG or PNG, at most 5 MB each, up to {MAX_DOCUMENTS} documents.</p>
            </div>
            <input ref={fileInputRef} type="file" multiple accept={DOCUMENT_ACCEPT} className="hidden" onChange={handleFilesChosen} />
            <Button variant="outline" size="sm" disabled={files.length >= MAX_DOCUMENTS || isSubmitting} onClick={() => fileInputRef.current.click()}>
              <PaperclipIcon aria-hidden="true" />
              Attach document
            </Button>
          </div>
          {fileError ? <p className="text-xs text-danger">{fileError}</p> : null}
          {files.length > 0 ? (
            <ul className="flex flex-col gap-1.5">
              {files.map((file, index) => (
                <li key={file.name + index} className="flex items-center justify-between gap-2 rounded-md border px-3 py-1.5 text-sm">
                  <span className="min-w-0 truncate">{file.name}</span>
                  <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                    {fileSizeText(file.size)}
                    <Button variant="ghost" size="icon-sm" onClick={() => removeFile(index)} disabled={isSubmitting} aria-label={'Remove ' + file.name}>
                      <XIcon aria-hidden="true" />
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </DialogBody>
      <DialogFooter>
        {/* Disable actions while the request is being submitted. */}
        <Button variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting || !canSubmit}>
          {isSubmitting ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
          Submit request
        </Button>
      </DialogFooter>
    </form>
  )
}

// POST /api/leaves (leave:request, own employee record only)
// Dialog wrapper that mounts a fresh request form each time it opens.
export function LeaveRequestDialog({ open, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>{open ? <RequestForm onDone={() => onOpenChange(false)} onCancel={() => onOpenChange(false)} /> : null}</DialogContent>
    </Dialog>
  )
}
