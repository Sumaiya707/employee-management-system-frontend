// Main purpose: Dialog form to create a new shift or edit an existing shift.
// Create (POST /api/shifts) or edit (PATCH /api/shifts/:id) a regular shift.
// A shift has exactly five fields: name, start time, end time, working days and
// the late-arrival grace period (10 minutes unless changed).
// A new shift is always active; the Shifts tab activates / deactivates it.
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
import { Input } from '@/components/ui/input'
import { applyFieldErrors, normalizeError } from '@/lib/apiError'
import { fieldA11y } from '@/lib/form'
import { useCreateShiftMutation, useUpdateShiftMutation } from './shiftsApi'

// The days of the week; the position is the day number the backend uses (0 = Sunday).
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

// The same rules as the backend's shift.validators.js.
// The checkboxes give the ticked days as text ("0", "1" ...); they are turned
// into numbers just before sending.
// Checks each shift field before the form can be sent.
const schema = z
  .object({
    name: z.string().trim().min(2, 'Shift name must be at least 2 characters').max(100, 'Shift name must be at most 100 characters'),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Enter a start time'),
    endTime: z.string().regex(/^\d{2}:\d{2}$/, 'Enter an end time'),
    workingDays: z.array(z.string()).min(1, 'Choose at least one working day'),
    graceMinutes: z
      .string()
      .regex(/^\d+$/, 'Enter whole minutes, e.g. 10')
      .refine((text) => Number(text) <= 120, 'Grace period must be at most 120 minutes'),
  })
  .refine((values) => values.startTime !== values.endTime, {
    message: 'End time must be different from the start time',
    path: ['endTime'],
  })

function ShiftForm({ shift, onDone, onCancel }) {
  const isEdit = Boolean(shift)
  const [createShift] = useCreateShiftMutation()
  const [updateShift] = useUpdateShiftMutation()
  const [formError, setFormError] = useState(null)

  // A new shift starts with Sunday to Thursday and 10 minutes grace.
  let startValues = { name: '', startTime: '09:00', endTime: '17:00', workingDays: ['0', '1', '2', '3', '4'], graceMinutes: '10' }
  let title = 'New shift'
  let submitText = 'Create shift'
  if (isEdit) {
    const days = []
    for (const day of shift.workingDays) {
      days.push(String(day))
    }
    startValues = {
      name: shift.name,
      startTime: shift.startTime,
      endTime: shift.endTime,
      workingDays: days,
      graceMinutes: String(shift.graceMinutes),
    }
    title = 'Edit ' + shift.name
    submitText = 'Save changes'
  }

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, dirtyFields, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: startValues })

  // Converts checkbox and input text values to numbers for the API.
  // The form values in the shape the backend expects (numbers instead of text).
  function toBackendValues(values) {
    const days = []
    for (const day of values.workingDays) {
      days.push(Number(day))
    }
    return {
      name: values.name,
      startTime: values.startTime,
      endTime: values.endTime,
      workingDays: days,
      graceMinutes: Number(values.graceMinutes),
    }
  }

  // Sends only changed fields when editing, or creates a new shift.
  async function onSubmit(values) {
    setFormError(null)
    const body = toBackendValues(values)
    try {
      if (isEdit) {
        // PATCH sends only the fields that were changed.
        const changes = {}
        for (const key of Object.keys(dirtyFields)) {
          changes[key] = body[key]
        }
        if (Object.keys(changes).length === 0) {
          onDone()
          return
        }
        await updateShift({ id: shift.id, changes: changes }).unwrap()
        toast.success('Shift updated')
      } else {
        const created = await createShift(body).unwrap()
        toast.success('Shift created', { description: created.name + ' can now be assigned in the roster.' })
      }
      onDone()
    } catch (error) {
      // Show server-side field errors next to their fields.
      const problem = normalizeError(error)
      const shown = applyFieldErrors(problem.fieldErrors, setError, ['name', 'startTime', 'endTime', 'workingDays', 'graceMinutes'])
      if (!shown) {
        setFormError(problem.message)
      }
    }
  }

  // Renders the shift fields, working day checkboxes, and dialog buttons.
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>Times are in the company time zone (24-hour), e.g. 09:00 to 17:00.</DialogDescription>
      </DialogHeader>
      <DialogBody className="flex flex-col gap-4">
        {formError ? <Alert variant="danger">{formError}</Alert> : null}
        {isEdit ? <Alert>Once a roster entry with this shift has started, only its name can change. For new hours, create a new shift.</Alert> : null}
        <FormField id="shift-name" label="Shift name" error={errors.name && errors.name.message} required>
          <Input autoComplete="off" placeholder="e.g. Morning Shift" {...fieldA11y('shift-name', errors.name)} {...register('name')} />
        </FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField id="shift-start" label="Start time" error={errors.startTime && errors.startTime.message} required>
            <Input type="time" {...fieldA11y('shift-start', errors.startTime)} {...register('startTime')} />
          </FormField>
          <FormField id="shift-end" label="End time" error={errors.endTime && errors.endTime.message} required>
            <Input type="time" {...fieldA11y('shift-end', errors.endTime)} {...register('endTime')} />
          </FormField>
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">
            Working days <span className="text-danger">*</span>
          </legend>
          {/* Every checkbox uses the same name, so the form collects the ticked days in a list. */}
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {WEEKDAYS.map((name, day) => (
              <label key={name} className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="size-4" value={String(day)} {...register('workingDays')} />
                {name}
              </label>
            ))}
          </div>
          {errors.workingDays ? <p className="mt-1.5 text-[13px] text-danger">{errors.workingDays.message}</p> : null}
        </fieldset>
        <FormField
          id="shift-grace"
          label="Late arrival grace period (minutes)"
          error={errors.graceMinutes && errors.graceMinutes.message}
          hint="A clock-in up to this many minutes after the start time still counts as Present."
          required
        >
          <Input type="number" min="0" max="120" className="w-32" {...fieldA11y('shift-grace', errors.graceMinutes, true)} {...register('graceMinutes')} />
        </FormField>
      </DialogBody>
      <DialogFooter>
        <Button variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
          {submitText}
        </Button>
      </DialogFooter>
    </form>
  )
}

// Mounts a fresh form whenever the dialog opens with a different shift.
// shift: null → create; a shift object → edit.
export function ShiftFormDialog({ open, shift, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open ? <ShiftForm key={shift ? shift.id : 'new'} shift={shift} onDone={() => onOpenChange(false)} onCancel={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  )
}
