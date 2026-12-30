// Main purpose: Dialog form to assign a shift for a date range or change a roster entry.
// Assign a shift for a date range (POST /api/shifts/roster) or change a roster
// entry (PATCH /api/shifts/roster/:id).
//
// The backend's rules, explained to HR in the form:
//   - one employee's entries cannot overlap (gaps are fine)
//   - a new entry cannot start in the past
//   - an entry that started before today keeps its shift and start date:
//     only its end date can change (to stop it from today, end it yesterday)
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
import { Input, NativeSelect } from '@/components/ui/input'
import { useListEmployeesQuery } from '@/features/employees/employeesApi'
import { applyFieldErrors, normalizeError } from '@/lib/apiError'
import { fieldA11y } from '@/lib/form'
import { formatDate, fullName, shiftTimeText } from '@/lib/format'
import { useCreateRosterEntryMutation, useListShiftsQuery, useUpdateRosterEntryMutation } from './shiftsApi'

// Checks the form fields and makes sure the end date is not before the start date.
const schema = z
  .object({
    employeeId: z.string().min(1, 'Select an employee'),
    shiftId: z.string().min(1, 'Select a shift'),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a start date'),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose an end date'),
  })
  // "YYYY-MM-DD" text can be compared directly.
  .refine((values) => values.startDate <= values.endDate, {
    message: 'End date must be on or after the start date',
    path: ['endDate'],
  })

function RosterForm({ entry, startWith, onDone, onCancel }) {
  const isEdit = Boolean(entry)
  // Only the end date may change for an entry that started before today.
  const onlyEndDate = isEdit && entry.onlyEndDateEditable
  const [createEntry] = useCreateRosterEntryMutation()
  const [updateEntry] = useUpdateRosterEntryMutation()
  const [formError, setFormError] = useState(null)

  // The choices: employees whose job status is Active, and active shifts.
  // (Up to 100 each; the backend checks the choice again.)
  const employees = useListEmployeesQuery({ limit: 100, sort: 'employeeCode', employmentStatus: 'active' }, { skip: isEdit })
  const shifts = useListShiftsQuery({ limit: 100, status: 'active' })

  // Fill the form with empty values, pre-set values, or the entry being edited.
  let startValues = { employeeId: '', shiftId: '', startDate: '', endDate: '' }
  if (startWith) {
    startValues.employeeId = startWith.employee.id
    startValues.startDate = startWith.startDate
  }
  let title = 'Assign a shift'
  let submitText = 'Assign shift'
  if (isEdit) {
    startValues = { employeeId: entry.employee.id, shiftId: entry.shift.id, startDate: entry.startDate, endDate: entry.endDate }
    title = 'Change roster entry'
    submitText = 'Save changes'
  }

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: startValues })

  // Saves the new or changed roster entry and shows the result message.
  async function onSubmit(values) {
    setFormError(null)
    try {
      if (isEdit) {
        // PATCH sends only what changed (the employee never changes).
        const changes = {}
        if (values.shiftId !== entry.shift.id) {
          changes.shiftId = values.shiftId
        }
        if (values.startDate !== entry.startDate) {
          changes.startDate = values.startDate
        }
        if (values.endDate !== entry.endDate) {
          changes.endDate = values.endDate
        }
        if (Object.keys(changes).length === 0) {
          onDone()
          return
        }
        await updateEntry({ id: entry.id, changes: changes }).unwrap()
        toast.success('Roster entry updated')
      } else {
        const created = await createEntry(values).unwrap()
        toast.success('Shift assigned', { description: created.shift.name + ' for ' + fullName(created.employee) + '.' })
      }
      onDone()
    } catch (error) {
      // Put server field errors on their fields, or show a general message.
      const problem = normalizeError(error)
      const shown = applyFieldErrors(problem.fieldErrors, setError, ['employeeId', 'shiftId', 'startDate', 'endDate'])
      if (!shown) {
        setFormError(problem.message)
      }
    }
  }

  // The shift choice: a dropdown, or plain text when it cannot change.
  // (A field that is not shown keeps its starting value in the form.)
  // While editing, the entry's own shift is always a choice (the list may still be loading).
  const shiftChoices = []
  if (isEdit) {
    shiftChoices.push(entry.shift)
  }
  if (shifts.data) {
    for (const shift of shifts.data.items) {
      if (!isEdit || shift.id !== entry.shift.id) {
        shiftChoices.push(shift)
      }
    }
  }

  let shiftField
  if (onlyEndDate) {
    shiftField = (
      <p className="text-sm">
        {entry.shift.name} · {shiftTimeText(entry.shift)}
      </p>
    )
  } else {
    let firstOption = 'Select a shift…'
    if (shifts.isLoading) {
      firstOption = 'Loading shifts…'
    } else if (shifts.data && shifts.data.items.length === 0) {
      firstOption = 'No active shifts yet'
    }
    shiftField = (
      <NativeSelect {...fieldA11y('roster-shift', errors.shiftId)} {...register('shiftId')}>
        <option value="">{firstOption}</option>
        {shiftChoices.map((shift) => (
          <option key={shift.id} value={shift.id}>
            {shift.name} ({shiftTimeText(shift)})
          </option>
        ))}
      </NativeSelect>
    )
  }

  // The employee: a dropdown for a new entry, plain text when editing.
  let fixedEmployee = null
  if (isEdit) {
    fixedEmployee = entry.employee
  } else if (startWith) {
    fixedEmployee = startWith.employee
  }
  let employeeField
  if (fixedEmployee) {
    employeeField = (
      <p className="text-sm">
        {fullName(fixedEmployee)} · #{fixedEmployee.employeeCode}
      </p>
    )
  } else {
    let firstOption = 'Select an employee…'
    if (employees.isLoading) {
      firstOption = 'Loading employees…'
    }
    employeeField = (
      <NativeSelect {...fieldA11y('roster-employee', errors.employeeId)} {...register('employeeId')}>
        <option value="">{firstOption}</option>
        {employees.data
          ? employees.data.items.map((employee) => (
              <option key={employee.id} value={employee.id}>
                #{employee.employeeCode} {fullName(employee)}
              </option>
            ))
          : null}
      </NativeSelect>
    )
  }

  // Shows the form fields, validation messages, and action buttons.
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>The employee works this shift on its working days from the start date to the end date (both included).</DialogDescription>
      </DialogHeader>
      <DialogBody className="flex flex-col gap-4">
        {formError ? <Alert variant="danger">{formError}</Alert> : null}
        {onlyEndDate ? (
          <Alert>
            This entry started on {formatDate(entry.startDate)}, so only its end date can change. To stop it from today, set the end date to yesterday and add a new
            entry.
          </Alert>
        ) : null}
        <FormField id="roster-employee" label="Employee" error={errors.employeeId && errors.employeeId.message} required={!fixedEmployee}>
          {employeeField}
        </FormField>
        <FormField id="roster-shift" label="Shift" error={errors.shiftId && errors.shiftId.message} required={!onlyEndDate}>
          {shiftField}
        </FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField id="roster-start" label="Start date" error={errors.startDate && errors.startDate.message} required={!onlyEndDate}>
            {onlyEndDate ? (
              <p className="text-sm">{formatDate(entry.startDate)}</p>
            ) : (
              <Input type="date" {...fieldA11y('roster-start', errors.startDate)} {...register('startDate')} />
            )}
          </FormField>
          <FormField id="roster-end" label="End date" error={errors.endDate && errors.endDate.message} required>
            <Input type="date" {...fieldA11y('roster-end', errors.endDate)} {...register('endDate')} />
          </FormField>
        </div>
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

// Opens the dialog only when needed and resets the form for each entry.
// entry: null → assign a new shift; a roster entry → change it.
// startWith: optional first values of a new entry ({ employee, startDate }).
export function RosterFormDialog({ open, entry, startWith, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open ? <RosterForm key={entry ? entry.id : 'new'} entry={entry} startWith={startWith} onDone={() => onOpenChange(false)} onCancel={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  )
}
