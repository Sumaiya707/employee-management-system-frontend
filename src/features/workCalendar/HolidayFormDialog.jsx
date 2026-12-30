// Main purpose: Shows the dialog form for adding or editing one holiday.
// Add or edit ONE holiday of the work calendar (used by WorkCalendarPage.jsx).
// The same form is used for both: holiday = null → Add, a holiday object → Edit
// (the form then starts with that holiday's values).
//
// This dialog does not talk to the backend itself. When the form is valid it calls
// onSave(values); the page puts the holiday into the list and saves the whole
// calendar. onSave gives back null when the save worked, or an error message,
// which this dialog then shows.
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2Icon } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { FormField } from '@/components/FormField'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input, NativeSelect } from '@/components/ui/input'
import { fieldA11y } from '@/lib/form'
import { HOLIDAY_APPLIES_TO_LABELS, HOLIDAY_CATEGORY_LABELS, HOLIDAY_DATE_RULE_LABELS, HOLIDAY_DATE_STATUS_LABELS } from '@/lib/format'

// The same rules as the backend (validators/workCalendar.validators.js).
const schema = z.object({
  name: z.string().trim().min(1, 'Enter the holiday name').max(100, 'Holiday name must be at most 100 characters'),
  date: z.string().min(1, 'Choose the holiday date'),
  category: z.string().min(1, 'Choose a category'),
  appliesTo: z.string().min(1, 'Choose who gets the holiday'),
  dateRule: z.string().min(1, 'Choose how the date is decided'),
  dateStatus: z.string().min(1, 'Choose the date status'),
})

// The options of one dropdown, from a label list such as HOLIDAY_CATEGORY_LABELS.
function Options({ labels }) {
  return Object.entries(labels).map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ))
}

function HolidayForm({ holiday, onSave, onCancel }) {
  // An existing holiday switches the form to edit mode.
  const isEdit = Boolean(holiday)
  const [formError, setFormError] = useState(null)

  // A new holiday starts as a fixed, confirmed holiday for everyone.
  let startValues = { name: '', date: '', category: '', appliesTo: 'everyone', dateRule: 'fixed', dateStatus: 'confirmed' }
  let title = 'New holiday'
  let submitText = 'Add holiday'
  if (isEdit) {
    // Older holidays have no category yet (null): the dropdown then starts empty.
    startValues = {
      name: holiday.name,
      date: holiday.date,
      category: holiday.category || '',
      appliesTo: holiday.appliesTo,
      dateRule: holiday.dateRule,
      dateStatus: holiday.dateStatus,
    }
    title = 'Edit ' + holiday.name
    submitText = 'Save changes'
  }

  // Set up the form with validation and the starting values.
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: startValues })

  // The date rule chosen right now (useWatch redraws the form when it changes).
  const dateRule = useWatch({ control, name: 'dateRule' })

  // When the date rule changes, suggest a fitting date status:
  //   fixed date            → always Confirmed (a fixed date never changes)
  //   Islamic moon sighting → Tentative until the official announcement
  // For the other rules the current choice is kept; the administrator decides.
  const dateRuleField = register('dateRule', {
    onChange: (event) => {
      if (event.target.value === 'fixed') {
        setValue('dateStatus', 'confirmed')
      } else if (event.target.value === 'islamic_moon_sighting') {
        setValue('dateStatus', 'tentative')
      }
    },
  })

  // Validate the values and send them to the page save handler.
  async function onSubmit(values) {
    setFormError(null)
    // A fixed date is always confirmed (the backend refuses "fixed + tentative").
    if (values.dateRule === 'fixed') {
      values.dateStatus = 'confirmed'
    }
    const problem = await onSave(values)
    if (problem) {
      setFormError(problem)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>Dates are always entered by hand: nothing is calculated or predicted.</DialogDescription>
      </DialogHeader>
      <DialogBody className="flex flex-col gap-4">
        {/* Show the save error returned by the page. */}
        {formError ? <Alert variant="danger">{formError}</Alert> : null}
        {/* Text, date and dropdown fields for the holiday details. */}
        <FormField id="holiday-name" label="Holiday name" error={errors.name && errors.name.message} required>
          <Input autoComplete="off" placeholder="e.g. Victory Day" {...fieldA11y('holiday-name', errors.name)} {...register('name')} />
        </FormField>
        <FormField id="holiday-date" label="Date" error={errors.date && errors.date.message} required>
          <Input type="date" {...fieldA11y('holiday-date', errors.date)} {...register('date')} />
        </FormField>
        <FormField id="holiday-category" label="Category" error={errors.category && errors.category.message} required>
          <NativeSelect {...fieldA11y('holiday-category', errors.category)} {...register('category')}>
            <option value="">Select a category…</option>
            <Options labels={HOLIDAY_CATEGORY_LABELS} />
          </NativeSelect>
        </FormField>
        <FormField id="holiday-applies-to" label="Holiday for" error={errors.appliesTo && errors.appliesTo.message} required>
          <NativeSelect {...fieldA11y('holiday-applies-to', errors.appliesTo)} {...register('appliesTo')}>
            <Options labels={HOLIDAY_APPLIES_TO_LABELS} />
          </NativeSelect>
        </FormField>
        <FormField id="holiday-date-rule" label="How the date is decided" error={errors.dateRule && errors.dateRule.message} required>
          <NativeSelect {...fieldA11y('holiday-date-rule', errors.dateRule)} {...dateRuleField}>
            <Options labels={HOLIDAY_DATE_RULE_LABELS} />
          </NativeSelect>
        </FormField>
        {/* A fixed date is always confirmed, so the status is only asked for the other rules. */}
        {dateRule !== 'fixed' ? (
          <FormField
            id="holiday-date-status"
            label="Date status"
            hint="Tentative: the date may still change after the official announcement. Both count as a day off."
            error={errors.dateStatus && errors.dateStatus.message}
            required
          >
            <NativeSelect {...fieldA11y('holiday-date-status', errors.dateStatus)} {...register('dateStatus')}>
              <Options labels={HOLIDAY_DATE_STATUS_LABELS} />
            </NativeSelect>
          </FormField>
        ) : null}
      </DialogBody>
      {/* Cancel closes the dialog; submit saves the holiday. */}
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

// holiday: null → add a new holiday; a holiday object → edit it.
// key: a new form each time the dialog opens, so it always starts with fresh values.
export function HolidayFormDialog({ open, holiday, formKey, onOpenChange, onSave }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Mount the form only while the dialog is open. */}
      <DialogContent>
        {open ? <HolidayForm key={formKey} holiday={holiday} onSave={onSave} onCancel={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  )
}
