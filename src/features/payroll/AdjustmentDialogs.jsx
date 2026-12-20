// Add or remove a manual adjustment of one person's pay. A reason is always
// required, and a removed adjustment stays visible to HR.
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
import { fieldA11y } from '@/lib/form'
import { useAddPayrollAdjustmentMutation, useRemovePayrollAdjustmentMutation } from './payrollApi'

const REASON_MESSAGE = 'Write the reason (at least 3 characters)'

function AddForm({ runId, lineId, onClose }) {
  const [addAdjustment, addState] = useAddPayrollAdjustmentMutation()
  const [type, setType] = useState('addition')
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [errors, setErrors] = useState({})

  async function submit(event) {
    event.preventDefault()
    const found = {}
    // Digits only: whole Taka, for example "1500".
    if (!/^\d+$/.test(amount.trim()) || Number(amount) < 1) {
      found.amount = 'Use whole Taka only, without commas or decimals'
    }
    if (reason.trim().length < 3) {
      found.reason = REASON_MESSAGE
    }
    setErrors(found)
    if (found.amount || found.reason) {
      return
    }
    try {
      await addAdjustment({ runId: runId, lineId: lineId, body: { type: type, amount: Number(amount), reason: reason.trim() } }).unwrap()
      toast.success('Adjustment added')
      onClose()
    } catch (problem) {
      const info = normalizeError(problem)
      setErrors({ ...info.fieldErrors, form: info.message })
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogHeader>
        <DialogTitle>Add an adjustment</DialogTitle>
        <DialogDescription>For example to correct the pay of an earlier month.</DialogDescription>
      </DialogHeader>
      <DialogBody className="flex min-h-0 flex-1 flex-col gap-4">
        {errors.form ? <Alert variant="danger">{errors.form}</Alert> : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="adjustment-type" label="Type" required>
            <NativeSelect value={type} onChange={(event) => setType(event.target.value)} {...fieldA11y('adjustment-type')}>
              <option value="addition">Addition (pay more)</option>
              <option value="deduction">Deduction (pay less)</option>
            </NativeSelect>
          </FormField>
          <FormField id="adjustment-amount" label="Amount (৳)" error={errors.amount} required>
            <Input inputMode="numeric" value={amount} onChange={(event) => setAmount(event.target.value)} {...fieldA11y('adjustment-amount', errors.amount)} />
          </FormField>
        </div>
        {type === 'deduction' ? (
          <Alert variant="warning">The Labour Act (section 125) allows only certain deductions, for example recovering an advance or an overpayment.</Alert>
        ) : null}
        <FormField id="adjustment-reason" label="Reason (the employee sees it)" error={errors.reason} required>
          <Textarea rows={3} maxLength={300} value={reason} onChange={(event) => setReason(event.target.value)} {...fieldA11y('adjustment-reason', errors.reason)} />
        </FormField>
      </DialogBody>
      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={addState.isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={addState.isLoading}>
          {addState.isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
          Add adjustment
        </Button>
      </DialogFooter>
    </form>
  )
}

export function AddAdjustmentDialog({ open, onOpenChange, runId, lineId }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>{open ? <AddForm runId={runId} lineId={lineId} onClose={() => onOpenChange(false)} /> : null}</DialogContent>
    </Dialog>
  )
}

// adjustment = the one to remove, or null (dialog closed).
export function RemoveAdjustmentDialog({ adjustment, onClose, runId, lineId }) {
  const [removeAdjustment, removeState] = useRemovePayrollAdjustmentMutation()
  const [reason, setReason] = useState('')
  const [error, setError] = useState(null)

  function close() {
    setReason('')
    setError(null)
    onClose()
  }

  async function confirm() {
    if (reason.trim().length < 3) {
      setError(REASON_MESSAGE)
      return
    }
    try {
      await removeAdjustment({ runId: runId, lineId: lineId, adjustmentId: adjustment.id, reason: reason.trim() }).unwrap()
      toast.success('Adjustment removed')
      close()
    } catch (problem) {
      setError(normalizeError(problem).message)
    }
  }

  return (
    <ConfirmDialog
      open={adjustment !== null}
      onOpenChange={close}
      title="Remove this adjustment?"
      description="It no longer counts, but it stays in the history."
      confirmText="Remove"
      destructive
      isWorking={removeState.isLoading}
      onConfirm={confirm}
    >
      <FormField id="remove-reason" label="Reason" error={error} required>
        <Textarea rows={2} maxLength={300} value={reason} onChange={(event) => setReason(event.target.value)} {...fieldA11y('remove-reason', error)} />
      </FormField>
    </ConfirmDialog>
  )
}
