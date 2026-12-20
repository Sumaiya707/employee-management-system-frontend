// Add a salary record, or correct one (POST /api/salaries/:employeeId).
//   correctRecord = null     → a NEW salary: "Initial salary" when the employee has
//                              no records yet, otherwise increment / promotion / adjustment.
//   correctRecord = a record → a CORRECTION of that record: it may fix the amounts and/or a
//                              wrongly entered month; a reason is required. The old record
//                              is kept as "Replaced" with its old values (never overwritten).
//
// How errors work:
//   findErrors() checks the CURRENT values every time the form is drawn. So as soon as
//   a value is corrected, its message disappears by itself.
//   The backend checks every value again; its messages are shown under the matching
//   field until that field is changed.
import { Loader2Icon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormField } from '@/components/FormField'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input, NativeSelect, Textarea } from '@/components/ui/input'
import { normalizeError } from '@/lib/apiError'
import { fieldA11y } from '@/lib/form'
import { formatDate, formatMonth, formatTaka, toDateInput } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAddSalaryRecordMutation } from './salariesApi'

// The allowance rows a new employee's form starts with (common in Bangladesh).
const STARTING_ALLOWANCES = [
  { name: 'House Rent', amount: '' },
  { name: 'Medical', amount: '' },
  { name: 'Conveyance', amount: '' },
]

// The same limits as the backend (validators/salary.validators.js).
const MAX_AMOUNT = 10000000
const MAX_ALLOWANCES = 10

// true for text that is a whole number, e.g. "30000" (not "30,000", "1.5" or "").
function isWholeNumber(text) {
  return /^\d+$/.test(text.trim())
}

// The number in an amount box; 0 while the box is empty or wrong.
function toAmount(text) {
  if (isWholeNumber(text)) {
    return Number(text.trim())
  }
  return 0
}

// What is wrong with a filled-in amount, or undefined when it is fine.
function findAmountError(label, text, min) {
  if (!isWholeNumber(text)) {
    return 'Use whole Taka only, without commas or decimals'
  }
  if (toAmount(text) < min) {
    return label + ' must be at least ' + formatTaka(min)
  }
  if (toAmount(text) > MAX_AMOUNT) {
    return label + ' must be at most ' + formatTaka(MAX_AMOUNT)
  }
  return undefined
}

// Checks every allowance row. Returns one { name, amount } of messages per row.
// A row with an empty amount means "not received": it is not checked and not saved.
function findAllowanceErrors(allowances) {
  const rowErrors = []
  const usedNames = []
  for (const allowance of allowances) {
    const rowError = {}
    if (allowance.amount.trim() !== '') {
      const name = allowance.name.trim().toLowerCase()
      if (name === '') {
        rowError.name = 'Enter the allowance name'
      } else if (usedNames.includes(name)) {
        rowError.name = 'This allowance is listed twice'
      }
      usedNames.push(name)
      rowError.amount = findAmountError('The amount', allowance.amount, 0)
    }
    rowErrors.push(rowError)
  }
  return rowErrors
}

// Checks the whole form.
//   triedToSave     "required" messages appear only after the first click on Save,
//                   so a new, empty form does not start full of red text
//   joiningMonth    e.g. "2026-12", or '' when it is not known (the backend still checks)
function findErrors(values, triedToSave, joiningMonth, isCorrection) {
  const errors = { rows: findAllowanceErrors(values.allowances) }

  if (values.effectiveMonth === '') {
    if (triedToSave) {
      errors.effectiveMonth = 'Choose the effective month'
    }
  } else if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(values.effectiveMonth)) {
    // Only possible in browsers without a month picker, where the month is typed.
    errors.effectiveMonth = 'Write the month as YYYY-MM, e.g. 2026-12'
  } else if (joiningMonth !== '' && values.effectiveMonth < joiningMonth) {
    // "YYYY-MM" text can be compared with <, like dates (the backend has the same rule).
    errors.effectiveMonth = 'Salary cannot start before the joining month (' + formatMonth(joiningMonth) + ')'
  }

  if (values.basicSalary.trim() === '') {
    if (triedToSave) {
      errors.basicSalary = 'Enter the basic salary'
    }
  } else {
    errors.basicSalary = findAmountError('Basic salary', values.basicSalary, 1)
  }

  if (isCorrection && triedToSave && values.note.trim() === '') {
    errors.note = 'Write the reason for the correction'
  }
  return errors
}

// The id of the first box with an error (from top to bottom), or null when all is fine.
function firstErrorId(errors) {
  if (errors.changeType) {
    return 'salary-type'
  }
  if (errors.effectiveMonth) {
    return 'salary-month'
  }
  if (errors.basicSalary) {
    return 'salary-basic'
  }
  const rows = errors.rows || []
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].name) {
      return 'salary-allowance-' + i + '-name'
    }
    if (rows[i].amount) {
      return 'salary-allowance-' + i + '-amount'
    }
  }
  if (errors.allowances) {
    return 'salary-allowance-0-name'
  }
  if (errors.note) {
    return 'salary-note'
  }
  return null
}

// Moves the cursor to a box; the browser also scrolls it into view.
function focusField(id) {
  const element = document.getElementById(id)
  if (element) {
    element.focus()
  }
}

// An amount box with the ৳ sign. It is a text box with a number keyboard, because
// scrolling over a type="number" box can change the amount by accident.
function TakaInput({ className, ...props }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground" aria-hidden="true">
        ৳
      </span>
      <Input type="text" inputMode="numeric" autoComplete="off" className={cn('pl-8 text-right tabular-nums', className)} {...props} />
    </div>
  )
}

// Basic + allowances = gross, worked out again whenever an amount changes.
function SalarySummary({ basic, totalAllowances }) {
  return (
    <dl className="flex flex-col gap-1.5 rounded-md border bg-muted/40 px-4 py-3 text-sm tabular-nums">
      <div className="flex justify-between gap-4">
        <dt className="text-muted-foreground">Basic salary</dt>
        <dd>{formatTaka(basic)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-muted-foreground">Total allowances</dt>
        <dd>{formatTaka(totalAllowances)}</dd>
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-4 border-t pt-2 font-semibold">
        <dt>Gross salary per month</dt>
        <dd className="text-base">{formatTaka(basic + totalAllowances)}</dd>
      </div>
    </dl>
  )
}

function SalaryForm({ employeeId, joiningDate, hasRecords, startFrom, correctRecord, onDone, onCancel }) {
  const isCorrection = Boolean(correctRecord)
  const isInitial = !isCorrection && !hasRecords
  const [addSalaryRecord, addState] = useAddSalaryRecordMutation()

  // The values the form starts with. A correction or a salary change starts
  // from an existing record, so only the changed amounts need typing.
  let startChangeType = 'increment'
  if (isCorrection) {
    startChangeType = 'correction'
  } else if (isInitial) {
    startChangeType = 'initial'
  }
  let startBasic = ''
  let startAllowances = STARTING_ALLOWANCES
  if (startFrom) {
    startBasic = String(startFrom.basicSalary)
    startAllowances = []
    for (const allowance of startFrom.allowances) {
      startAllowances.push({ name: allowance.name, amount: String(allowance.amount) })
    }
  }

  // A correction starts with the month of the record being corrected; change it
  // only when the month itself was entered wrongly.
  let originalMonth = ''
  if (isCorrection) {
    originalMonth = correctRecord.effectiveMonth
  }

  const [changeType, setChangeType] = useState(startChangeType)
  const [effectiveMonth, setEffectiveMonth] = useState(originalMonth)
  const [basicSalary, setBasicSalary] = useState(startBasic)
  const [allowances, setAllowances] = useState(startAllowances)
  const [note, setNote] = useState('')
  const [triedToSave, setTriedToSave] = useState(false)
  // Messages from the backend: one per field, and one general message for
  // problems that belong to no field (e.g. no connection).
  const [serverErrors, setServerErrors] = useState({})
  const [formError, setFormError] = useState(null)

  // "2026-12-05" → "2026-12"; '' while the joining date is not known.
  const joiningMonth = toDateInput(joiningDate).slice(0, 7)

  // Not stored in state: worked out from the current values, so it can never be out of date.
  const values = { effectiveMonth: effectiveMonth, basicSalary: basicSalary, allowances: allowances, note: note }
  const errors = findErrors(values, triedToSave, joiningMonth, isCorrection)

  // The message shown under a field: our own check first, then the backend's.
  function errorFor(field) {
    return errors[field] || serverErrors[field]
  }

  // Called whenever a field changes: a backend message about the old value is now out of date.
  function clearServerErrors(field) {
    setServerErrors({ ...serverErrors, [field]: undefined })
    setFormError(null)
  }

  // Changes one allowance row. A new list is made, because React only notices a
  // change when it receives a NEW array (it does not see changes inside the old one).
  function changeAllowance(index, field, value) {
    const updated = []
    for (let i = 0; i < allowances.length; i++) {
      if (i === index) {
        updated.push({ ...allowances[i], [field]: value })
      } else {
        updated.push(allowances[i])
      }
    }
    setAllowances(updated)
    clearServerErrors('allowances')
  }

  function addAllowance() {
    setAllowances([...allowances, { name: '', amount: '' }])
    clearServerErrors('allowances')
  }

  function removeAllowance(index) {
    const updated = []
    for (let i = 0; i < allowances.length; i++) {
      if (i !== index) {
        updated.push(allowances[i])
      }
    }
    setAllowances(updated)
    clearServerErrors('allowances')
  }

  // Gross salary = basic salary + every allowance (the server works it out again).
  let totalAllowances = 0
  for (const allowance of allowances) {
    totalAllowances = totalAllowances + toAmount(allowance.amount)
  }

  // Shows the backend's messages next to the fields they belong to.
  function showServerProblem(problem) {
    const found = {}
    for (const [field, message] of Object.entries(problem.fieldErrors)) {
      if (['changeType', 'effectiveMonth', 'basicSalary', 'note'].includes(field)) {
        found[field] = message
      } else if (field.startsWith('allowances')) {
        // e.g. "allowances.0.amount"
        found.allowances = message
      }
    }
    setServerErrors(found)
    const id = firstErrorId(found)
    if (id) {
      focusField(id)
    } else {
      // No field to show it at: use the general message.
      setFormError(problem.message)
    }
  }

  async function onSubmit(event) {
    event.preventDefault()
    setFormError(null)
    setServerErrors({})
    setTriedToSave(true)

    // Check everything, now including the "required" rules (true). Wrong → do not send.
    const id = firstErrorId(findErrors(values, true, joiningMonth, isCorrection))
    if (id) {
      focusField(id)
      return
    }

    // Allowances without an amount are not received, so they are left out.
    const allowanceList = []
    for (const allowance of allowances) {
      if (allowance.amount.trim() !== '') {
        allowanceList.push({ name: allowance.name.trim(), amount: toAmount(allowance.amount) })
      }
    }

    // Both kinds send the month. For a correction, the same month means "keep it".
    const body = { changeType: changeType, effectiveMonth: effectiveMonth, basicSalary: toAmount(basicSalary), allowances: allowanceList, note: note }
    if (isCorrection) {
      body.correctsRecordId = correctRecord.id
    }

    try {
      await addSalaryRecord({ employeeId: employeeId, body: body }).unwrap()
      if (isCorrection) {
        toast.success('Salary record corrected')
      } else {
        toast.success('Salary record added')
      }
      onDone()
    } catch (error) {
      showServerProblem(normalizeError(error))
    }
  }

  let title = 'Add salary change'
  let description = 'A salary change adds a new record. Earlier salaries stay in the history.'
  let monthHint = 'A raise entered during a month is paid from the next payroll month; earlier months are paid later as arrears.'
  if (isCorrection) {
    title = 'Correct salary for ' + formatMonth(correctRecord.effectiveMonth)
    description = 'Use a correction only for a wrongly entered record. The old record is kept in the history as “Replaced”.'
    monthHint = 'Change the month only if it was entered wrongly. The replaced record keeps its old month in the history.'
  } else if (isInitial) {
    title = 'Add initial salary'
    description = 'The employee’s first salary. Later changes are added as new records.'
    monthHint = 'The first month this salary is paid.'
  }
  if (joiningMonth !== '') {
    monthHint = 'Joined ' + formatDate(joiningDate) + '. Salary can start from ' + formatMonth(joiningMonth) + '. ' + monthHint
  }

  const typeError = errorFor('changeType')
  const monthError = errorFor('effectiveMonth')
  const basicError = errorFor('basicSalary')
  const allowancesError = errorFor('allowances')
  const noteError = errorFor('note')

  return (
    // The form fills the dialog (which has a maximum height). Only DialogBody scrolls,
    // so the title and the Cancel / Save buttons always stay visible.
    <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogHeader className="shrink-0">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <DialogBody className="flex min-h-0 flex-1 flex-col gap-5">
        {/* A new salary (not the first one and not a correction) chooses its reason. */}
        {!isCorrection && !isInitial ? (
          <FormField id="salary-type" label="Type of change" error={typeError} required>
            <NativeSelect
              {...fieldA11y('salary-type', typeError)}
              value={changeType}
              onChange={(event) => {
                setChangeType(event.target.value)
                clearServerErrors('changeType')
              }}
            >
              <option value="increment">Increment</option>
              <option value="promotion">Promotion</option>
              <option value="adjustment">Adjustment</option>
            </NativeSelect>
          </FormField>
        ) : null}

        <FormField id="salary-month" label="Effective month" error={monthError} hint={monthHint} required>
          <Input
            type="month"
            min={joiningMonth || undefined}
            {...fieldA11y('salary-month', monthError, true)}
            value={effectiveMonth}
            onChange={(event) => {
              setEffectiveMonth(event.target.value)
              clearServerErrors('effectiveMonth')
            }}
          />
        </FormField>

        <FormField id="salary-basic" label="Basic salary per month" error={basicError} required>
          <TakaInput
            className="h-11 text-base font-semibold"
            {...fieldA11y('salary-basic', basicError)}
            value={basicSalary}
            onChange={(event) => {
              setBasicSalary(event.target.value)
              clearServerErrors('basicSalary')
            }}
          />
        </FormField>

        <fieldset className="flex min-w-0 flex-col gap-2">
          <legend className="text-sm font-medium">Allowances per month</legend>
          <p className="text-xs text-muted-foreground">Optional. Leave the amount empty for an allowance the employee does not receive.</p>
          {allowancesError ? <p className="text-xs text-danger">{allowancesError}</p> : null}

          {allowances.length > 0 ? (
            <div className="flex gap-2 text-xs font-medium text-muted-foreground" aria-hidden="true">
              <span className="flex-1">Name</span>
              <span className="w-32 sm:w-40">Amount</span>
              <span className="w-8" />
            </div>
          ) : null}

          {allowances.map((allowance, index) => {
            const nameId = 'salary-allowance-' + index + '-name'
            const amountId = 'salary-allowance-' + index + '-amount'
            const rowError = errors.rows[index]
            return (
              <div key={index}>
                <div className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <Input
                      {...fieldA11y(nameId, rowError.name)}
                      aria-label={'Allowance ' + (index + 1) + ' name'}
                      placeholder="Name, e.g. Medical"
                      maxLength={50}
                      value={allowance.name}
                      onChange={(event) => changeAllowance(index, 'name', event.target.value)}
                    />
                  </div>
                  <div className="w-32 shrink-0 sm:w-40">
                    <TakaInput
                      {...fieldA11y(amountId, rowError.amount)}
                      aria-label={'Allowance ' + (index + 1) + ' amount in Taka'}
                      value={allowance.amount}
                      onChange={(event) => changeAllowance(index, 'amount', event.target.value)}
                    />
                  </div>
                  <Button variant="row-danger" size="icon-sm" onClick={() => removeAllowance(index)}>
                    <Trash2Icon aria-hidden="true" />
                    <span className="sr-only">Remove allowance {index + 1}</span>
                  </Button>
                </div>
                {rowError.name ? (
                  <p id={nameId + '-error'} className="mt-1 text-xs text-danger">
                    {rowError.name}
                  </p>
                ) : null}
                {rowError.amount ? (
                  <p id={amountId + '-error'} className="mt-1 text-xs text-danger">
                    {rowError.amount}
                  </p>
                ) : null}
              </div>
            )
          })}
          <div>
            <Button variant="outline" size="sm" onClick={addAllowance} disabled={allowances.length >= MAX_ALLOWANCES}>
              <PlusIcon aria-hidden="true" />
              Add allowance
            </Button>
          </div>
        </fieldset>

        <SalarySummary basic={toAmount(basicSalary)} totalAllowances={totalAllowances} />

        <FormField id="salary-note" label={isCorrection ? 'Reason for the correction' : 'Note (optional)'} error={noteError} required={isCorrection}>
          <Textarea
            rows={2}
            maxLength={300}
            {...fieldA11y('salary-note', noteError)}
            value={note}
            onChange={(event) => {
              setNote(event.target.value)
              clearServerErrors('note')
            }}
          />
        </FormField>
      </DialogBody>

      {/* Outside the scrolling part, so a general problem is seen next to the Save button. */}
      {formError ? (
        <div className="shrink-0 border-t px-5 py-2">
          <Alert variant="danger" className="py-2">
            {formError}
          </Alert>
        </div>
      ) : null}
      <DialogFooter className="shrink-0">
        <Button variant="outline" onClick={onCancel} disabled={addState.isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={addState.isLoading}>
          {addState.isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
          {isCorrection ? 'Save correction' : 'Save salary'}
        </Button>
      </DialogFooter>
    </form>
  )
}

// open / onOpenChange: like every dialog. See SalaryForm above for the other props.
// joiningDate: the employee's joining date, or undefined while it is not known.
// startFrom: the record whose amounts fill the form (the corrected record, or the current salary).
export function SalaryFormDialog({ open, onOpenChange, employeeId, joiningDate, hasRecords, startFrom, correctRecord }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        {open ? (
          <SalaryForm
            key={correctRecord ? correctRecord.id : 'new'}
            employeeId={employeeId}
            joiningDate={joiningDate}
            hasRecords={hasRecords}
            startFrom={startFrom}
            correctRecord={correctRecord}
            onDone={() => onOpenChange(false)}
            onCancel={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
