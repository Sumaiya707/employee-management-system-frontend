// Record that people were paid, or cancel a wrong record (Super Admin only).
// PeopleDesk sends no money: HR pays outside PeopleDesk and records it here.
import { Loader2Icon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { FormField } from '@/components/FormField'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input, NativeSelect, Textarea } from '@/components/ui/input'
import { normalizeError } from '@/lib/apiError'
import { todayInBangladesh } from '@/lib/calendarDates'
import { fieldA11y } from '@/lib/form'
import { formatMonth, formatTaka } from '@/lib/format'
import { useCancelPaymentMutation, useRecordPaymentsMutation } from './payrollApi'
import { PAYMENT_METHODS, peopleText } from './payrollLabels'

function RecordForm({ run, lines, onClose }) {
  const [recordPayments, state] = useRecordPaymentsMutation()
  const [paidOn, setPaidOn] = useState(todayInBangladesh())
  const [method, setMethod] = useState('')
  const [note, setNote] = useState('')
  // The reference number of each person: { lineId: "TRX123" }.
  const [references, setReferences] = useState({})
  const [errors, setErrors] = useState({})

  const needsReference = method !== '' && method !== 'cash'
  const firstReference = references[lines[0].id] || ''
  let total = 0
  for (const line of lines) {
    total = total + line.netSalary
  }

  // For example one bank transfer that paid everybody.
  function copyFirstReference() {
    const copies = {}
    for (const line of lines) {
      copies[line.id] = firstReference
    }
    setReferences(copies)
  }

  async function submit(event) {
    event.preventDefault()
    const people = []
    let isReferenceMissing = false
    for (const line of lines) {
      let reference = ''
      if (needsReference) {
        reference = (references[line.id] || '').trim()
        if (reference === '') {
          isReferenceMissing = true
        }
      }
      people.push({ lineId: line.id, reference: reference })
    }

    const found = {}
    if (!paidOn) {
      found.paidOn = 'Choose the payment date'
    } else if (paidOn > todayInBangladesh()) {
      found.paidOn = 'The payment date cannot be in the future'
    }
    if (!method) {
      found.method = 'Choose how it was paid'
    }
    if (isReferenceMissing) {
      found.people = 'Enter the reference number of every payment'
    }
    setErrors(found)
    if (Object.keys(found).length > 0) {
      return
    }
    try {
      await recordPayments({ runId: run.id, body: { paidOn: paidOn, method: method, note: note.trim(), people: people } }).unwrap()
      toast.success('Payment recorded for ' + peopleText(lines.length))
      onClose(true)
    } catch (problem) {
      const info = normalizeError(problem)
      setErrors({ ...info.fieldErrors, form: info.message })
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogHeader>
        <DialogTitle>Record payment</DialogTitle>
        <DialogDescription>
          {formatMonth(run.month)} · {peopleText(lines.length)} · {formatTaka(total)}. PeopleDesk does not send money: record only what was really paid.
        </DialogDescription>
      </DialogHeader>
      <DialogBody className="flex min-h-0 flex-1 flex-col gap-4">
        {errors.form ? <Alert variant="danger">{errors.form}</Alert> : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="payment-date" label="Payment date" error={errors.paidOn} required>
            <Input
              type="date"
              min={run.month + '-01'}
              max={todayInBangladesh()}
              value={paidOn}
              onChange={(event) => setPaidOn(event.target.value)}
              {...fieldA11y('payment-date', errors.paidOn)}
            />
          </FormField>
          <FormField id="payment-method" label="Payment method" error={errors.method} required>
            <NativeSelect value={method} onChange={(event) => setMethod(event.target.value)} {...fieldA11y('payment-method', errors.method)}>
              <option value="">Choose</option>
              {Object.keys(PAYMENT_METHODS).map((key) => (
                <option key={key} value={key}>
                  {PAYMENT_METHODS[key]}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        </div>

        <div>
          <p className="text-sm font-medium">Who was paid</p>
          {errors.people ? <p className="mt-1 text-xs text-danger">{errors.people}</p> : null}
          <ul className="mt-2 divide-y rounded-md border">
            {lines.map((line) => (
              <li key={line.id} className="flex flex-col gap-2 px-3 py-2.5 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="min-w-0">
                    {line.employeeName} <span className="text-muted-foreground">· ID {line.employeeCode}</span>
                  </span>
                  <span className="font-medium tabular-nums">{formatTaka(line.netSalary)}</span>
                </div>
                {needsReference ? (
                  <Input
                    value={references[line.id] || ''}
                    maxLength={100}
                    placeholder="Reference number"
                    aria-label={'Reference number for ' + line.employeeName}
                    aria-invalid={errors.people && !(references[line.id] || '').trim() ? true : undefined}
                    onChange={(event) => setReferences({ ...references, [line.id]: event.target.value })}
                  />
                ) : null}
              </li>
            ))}
          </ul>
          {needsReference && lines.length > 1 && firstReference !== '' ? (
            <Button variant="outline" size="sm" className="mt-2" onClick={copyFirstReference}>
              Use the first reference for everyone
            </Button>
          ) : null}
        </div>

        <FormField id="payment-note" label="Note (optional)" error={errors.note}>
          <Textarea rows={2} maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} {...fieldA11y('payment-note', errors.note)} />
        </FormField>
      </DialogBody>
      <DialogFooter>
        <Button variant="outline" onClick={() => onClose(false)} disabled={state.isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={state.isLoading}>
          {state.isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
          Record payment
        </Button>
      </DialogFooter>
    </form>
  )
}

// lines = the people to pay, or [] (dialog closed). onClose(true) = it was recorded.
export function RecordPaymentDialog({ run, lines, onClose }) {
  return (
    <Dialog open={lines.length > 0} onOpenChange={() => onClose(false)}>
      <DialogContent>{lines.length > 0 ? <RecordForm run={run} lines={lines} onClose={onClose} /> : null}</DialogContent>
    </Dialog>
  )
}

// payment = the one to cancel (with employeeName), or null (dialog closed).
export function CancelPaymentDialog({ run, payment, onClose }) {
  const [cancelPayment, state] = useCancelPaymentMutation()
  const [reason, setReason] = useState('')
  const [error, setError] = useState(null)

  function close() {
    setReason('')
    setError(null)
    onClose()
  }

  async function confirm() {
    if (reason.trim().length < 3) {
      setError('Write the reason (at least 3 characters)')
      return
    }
    try {
      await cancelPayment({ runId: run.id, paymentId: payment.id, reason: reason.trim() }).unwrap()
      toast.success('Payment cancelled')
      close()
    } catch (problem) {
      setError(normalizeError(problem).message)
    }
  }

  return (
    <ConfirmDialog
      open={payment !== null}
      onOpenChange={close}
      title="Cancel this payment record?"
      description={payment ? payment.employeeName + ' is then “Not paid yet” again. The cancelled record stays in the list. No money is returned.' : ''}
      confirmText="Cancel the payment"
      destructive
      isWorking={state.isLoading}
      onConfirm={confirm}
    >
      <FormField id="cancel-reason" label="Reason" error={error} required>
        <Textarea rows={2} maxLength={300} value={reason} onChange={(event) => setReason(event.target.value)} {...fieldA11y('cancel-reason', error)} />
      </FormField>
    </ConfirmDialog>
  )
}
