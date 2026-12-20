// The form for one PREPARED action, in a dialog.
//
//   1. "records" fields come from PeopleDesk and are locked (shown, not edited).
//   2. "user" fields are always EMPTY: only the user knows the real times,
//      reasons and decisions. PeopleDesk never fills them in.
//   3. "Review" shows a summary first. Only "Confirm and send" sends it, through
//      the NORMAL PeopleDesk endpoint (correction, leave, review). That
//      endpoint checks the permissions and the records again.
import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { Loader2Icon, LockIcon } from 'lucide-react'
import { toast } from 'sonner'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input, NativeSelect, Textarea } from '@/components/ui/input'
import { useApplyCorrectionMutation, useRejectCorrectionMutation, useSubmitCorrectionMutation } from '@/features/aiTasks/aiTasksApi'
import { useSession } from '@/features/auth/useSession'
import { useReviewLeaveMutation, useSubmitLeaveMutation } from '@/features/leave/leaveApi'
import { useListActiveLeaveTypesQuery } from '@/features/leaveTypes/leaveTypesApi'
import { normalizeError } from '@/lib/apiError'
import { formatDate } from '@/lib/format'
import { hasPermission } from '@/lib/permissions'
import { monitorApi } from './monitorApi'
import { ACTION_LABELS, CHOICE_LABELS, labelOf } from './monitorLabels'

// What the confirm button says, per action.
const SEND_TEXT = {
  attendance_correction: 'Confirm and send to HR',
  leave_request: 'Confirm and send leave request',
  review_correction: 'Confirm decision',
  review_leave: 'Confirm decision',
}

// Shows a locked value in a friendly way (a "YYYY-MM-DD" day as a date).
function shownValue(field) {
  if (typeof field.value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(field.value)) {
    return formatDate(field.value)
  }
  if (field.value === '' || field.value === null || field.value === undefined) {
    return '—'
  }
  return String(field.value)
}

// Should this user field be shown right now? The "excess" fields of a sick
// leave review only matter when approving, and the other leave type and the
// agreement only when the extra days are taken from paid leave.
function isFieldShown(field, values) {
  if (field.name.startsWith('excess.')) {
    if (values.decision !== 'approved') {
      return false
    }
    if (field.name === 'excess.leaveType' || field.name === 'excess.employeeAgreed') {
      return values['excess.treatment'] === 'paid_leave'
    }
  }
  return true
}

// Is this field required right now? (A rejection always needs a note.)
function isFieldRequired(field, values) {
  if (field.required) {
    return true
  }
  if (field.name === 'note' && (values.decision === 'reject' || values.decision === 'rejected')) {
    return true
  }
  if (field.name.startsWith('excess.') && field.name !== 'excess.employeeAgreed' && isFieldShown(field, values)) {
    return true
  }
  return false
}

// Puts "a.b" = value into an object as { a: { b: value } }.
function setPath(body, name, value) {
  const parts = name.split('.')
  if (parts.length === 1) {
    body[name] = value
    return
  }
  if (!body[parts[0]]) {
    body[parts[0]] = {}
  }
  body[parts[0]][parts[1]] = value
}

// The request body: locked record values + what the user typed (empty optional
// values are left out). Only fields marked "send" are sent.
function buildBody(fields, values) {
  const body = {}
  for (const field of fields) {
    if (!field.send || !isFieldShown(field, values)) {
      continue
    }
    let value = field.source === 'records' ? field.value : values[field.name]
    if (typeof value === 'string') {
      value = value.trim()
    }
    if (value === '' || value === undefined || value === null) {
      continue
    }
    setPath(body, field.name, value)
  }
  return body
}

// The first field error, or the general message.
function errorText(error) {
  const problem = normalizeError(error)
  const fieldErrors = Object.values(problem.fieldErrors || {})
  return fieldErrors.length > 0 ? fieldErrors[0] : problem.message
}

function UserInput({ field, value, onChange, leaveTypes, required }) {
  const id = 'monitor-field-' + field.name.replace('.', '-')
  let control
  if (field.type === 'time') {
    control = <Input id={id} type="time" value={value} onChange={(event) => onChange(event.target.value)} required={required} />
  } else if (field.type === 'choice') {
    control = (
      <NativeSelect id={id} value={value} onChange={(event) => onChange(event.target.value)} required={required}>
        <option value="">Choose…</option>
        {field.choices.map((choice) => (
          <option key={choice} value={choice}>
            {labelOf(CHOICE_LABELS, choice)}
          </option>
        ))}
      </NativeSelect>
    )
  } else if (field.type === 'leave_type') {
    control = (
      <NativeSelect id={id} value={value} onChange={(event) => onChange(event.target.value)} required={required} disabled={!leaveTypes}>
        <option value="">{leaveTypes ? 'Choose a leave type…' : 'Leave types are not available'}</option>
        {(leaveTypes || []).map((leaveType) => (
          <option key={leaveType.code} value={leaveType.code}>
            {leaveType.name}
          </option>
        ))}
      </NativeSelect>
    )
  } else if (field.type === 'boolean') {
    return (
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={value === true} onChange={(event) => onChange(event.target.checked)} className="size-4" />
        {field.label}
      </label>
    )
  } else if (field.name === 'reason' || field.name === 'note') {
    control = <Textarea id={id} value={value} onChange={(event) => onChange(event.target.value)} required={required} maxLength={300} />
  } else {
    control = <Input id={id} value={value} onChange={(event) => onChange(event.target.value)} required={required} />
  }
  return (
    <FormField id={id} label={field.label} required={required}>
      {control}
    </FormField>
  )
}

export function CaseActionForm({ prepared, monitorCase, onClose }) {
  const dispatch = useDispatch()
  const { user } = useSession()
  const [values, setValues] = useState({})
  const [step, setStep] = useState('edit') // "edit" -> "confirm"
  const [error, setError] = useState('')

  const [submitCorrection, correctionState] = useSubmitCorrectionMutation()
  const [applyCorrection, applyState] = useApplyCorrectionMutation()
  const [rejectCorrection, rejectState] = useRejectCorrectionMutation()
  const [submitLeave, leaveState] = useSubmitLeaveMutation()
  const [reviewLeave, reviewState] = useReviewLeaveMutation()
  const isSending =
    correctionState.isLoading || applyState.isLoading || rejectState.isLoading || leaveState.isLoading || reviewState.isLoading

  // Leave types are loaded only when the form needs one (and the user may list them).
  const needsLeaveTypes = prepared.fields.some((field) => field.type === 'leave_type')
  const leaveTypes = useListActiveLeaveTypesQuery(undefined, { skip: !needsLeaveTypes || !hasPermission(user, 'leave:request') })

  const recordFields = prepared.fields.filter((field) => field.source === 'records')
  const userFields = prepared.fields.filter((field) => field.source === 'user' && isFieldShown(field, values))

  function setValue(name, value) {
    setValues({ ...values, [name]: value })
  }

  // Step 1 -> 2: every required field must be filled in.
  function handleReview(event) {
    event.preventDefault()
    setError('')
    for (const field of userFields) {
      const value = values[field.name]
      const isEmpty = value === undefined || value === '' || (typeof value === 'string' && value.trim() === '')
      if (isFieldRequired(field, values) && field.type !== 'boolean' && isEmpty) {
        setError('Fill in: ' + field.label)
        return
      }
    }
    setStep('confirm')
  }

  // Step 2: the user confirmed. Send it through the normal PeopleDesk endpoint.
  async function handleSend() {
    setError('')
    const body = buildBody(prepared.fields, values)
    try {
      if (prepared.action === 'attendance_correction') {
        await submitCorrection(body).unwrap()
        toast.success('Your attendance correction request has been submitted. It is waiting for HR to review.', {
          description: 'You will get a notification when HR decides.',
        })
      } else if (prepared.action === 'leave_request') {
        await submitLeave(body).unwrap()
        toast.success('Leave request sent')
      } else if (prepared.action === 'review_correction') {
        if (body.decision === 'apply') {
          await applyCorrection({ id: monitorCase.refId, note: body.note }).unwrap()
          toast.success('Correction applied')
        } else {
          await rejectCorrection({ id: monitorCase.refId, note: body.note }).unwrap()
          toast.success('Correction request rejected')
        }
      } else if (prepared.action === 'review_leave') {
        await reviewLeave({ id: monitorCase.refId, decision: body.decision, note: body.note || '', excess: body.excess }).unwrap()
        toast.success(body.decision === 'approved' ? 'Leave approved' : 'Leave rejected')
      }
      // The case and the list are read again. PeopleDesk has already checked
      // the case again after the request was saved, so it shows the new situation.
      dispatch(monitorApi.util.invalidateTags(['MonitorCase']))
      onClose()
    } catch (sendError) {
      setError(errorText(sendError))
      setStep('edit')
      // Refused (for example a request for this day was already sent): load the
      // case again so the page behind the dialog shows the real situation.
      dispatch(monitorApi.util.invalidateTags(['MonitorCase']))
    }
  }

  // What will be sent, in words, for the confirm step.
  const summary = []
  for (const field of prepared.fields) {
    if (field.source === 'records' || !isFieldShown(field, values)) {
      continue
    }
    let text = values[field.name]
    if (field.type === 'boolean') {
      text = values[field.name] === true ? 'Yes' : 'No'
    } else if (field.type === 'choice') {
      text = labelOf(CHOICE_LABELS, text)
    } else if (field.type === 'leave_type' && leaveTypes.data) {
      const found = leaveTypes.data.find((leaveType) => leaveType.code === text)
      text = found ? found.name : text
    }
    if (text) {
      summary.push({ label: field.label, text: text })
    }
  }

  return (
    <Dialog open onOpenChange={(next) => !next && !isSending && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{labelOf(ACTION_LABELS, prepared.action)}</DialogTitle>
          <DialogDescription>{step === 'edit' ? 'Check the details from PeopleDesk and fill in the rest yourself.' : 'Please check before you confirm.'}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleReview} className="flex min-h-0 flex-col">
          <DialogBody className="space-y-5">
            {recordFields.length > 0 ? (
              <div className="rounded-md border bg-muted/30 p-3">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <LockIcon className="size-3.5" aria-hidden="true" />
                  From PeopleDesk records
                </p>
                <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
                  {recordFields.map((field) => (
                    <div key={field.name} className="contents">
                      <dt className="text-muted-foreground">{field.label}</dt>
                      <dd className="font-medium text-foreground">{shownValue(field)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}

            {step === 'edit' ? (
              <div className="space-y-4">
                {userFields.map((field) => (
                  <UserInput
                    key={field.name}
                    field={field}
                    value={values[field.name] === undefined ? (field.type === 'boolean' ? false : '') : values[field.name]}
                    onChange={(value) => setValue(field.name, value)}
                    leaveTypes={leaveTypes.data}
                    required={isFieldRequired(field, values)}
                  />
                ))}
              </div>
            ) : (
              <div>
                <p className="mb-2 text-xs font-medium text-muted-foreground">What you entered</p>
                <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
                  {summary.map((row) => (
                    <div key={row.label} className="contents">
                      <dt className="text-muted-foreground">{row.label}</dt>
                      <dd className="font-medium break-words text-foreground">{row.text}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {prepared.notes.length > 0 ? (
              <ul className="list-disc space-y-1 pl-5 text-[13px] text-muted-foreground">
                {prepared.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            ) : null}

            {error ? (
              <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-[13px] text-danger">
                {error}
              </p>
            ) : null}
          </DialogBody>

          <DialogFooter>
            {step === 'edit' ? (
              <>
                <Button type="button" variant="outline" onClick={onClose}>
                  Cancel
                </Button>
                <Button type="submit">Review</Button>
              </>
            ) : (
              <>
                <Button type="button" variant="outline" onClick={() => setStep('edit')} disabled={isSending}>
                  Back
                </Button>
                <Button type="button" onClick={handleSend} disabled={isSending}>
                  {isSending ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
                  {SEND_TEXT[prepared.action] || 'Confirm'}
                </Button>
              </>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
