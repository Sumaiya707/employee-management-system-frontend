// Starts the payroll of a finished month (POST /api/payroll/runs).
// The Super Admin also chooses the group; HR always prepares the staff payroll.
import { Loader2Icon } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { FormField } from '@/components/FormField'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input, NativeSelect } from '@/components/ui/input'
import { useSession } from '@/features/auth/useSession'
import { normalizeError } from '@/lib/apiError'
import { fieldA11y } from '@/lib/form'
import { GROUP_LABELS } from './payrollLabels'
import { useCreatePayrollRunMutation } from './payrollApi'

// The last finished month as "YYYY-MM", e.g. in December 2026: "2026-11".
function lastMonth() {
  const today = new Date()
  const date = new Date(today.getFullYear(), today.getMonth() - 1, 1)
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0')
}

function CreateForm({ onClose }) {
  const navigate = useNavigate()
  const { isSuperAdmin } = useSession()
  const [createRun, createState] = useCreatePayrollRunMutation()
  const [month, setMonth] = useState(lastMonth())
  const [group, setGroup] = useState('staff')
  const [error, setError] = useState(null)

  async function submit(event) {
    event.preventDefault()
    setError(null)
    try {
      const run = await createRun({ month: month, group: group }).unwrap()
      toast.success('Payroll created')
      navigate('/payroll/' + run.id)
    } catch (problem) {
      const info = normalizeError(problem)
      setError(info.fieldErrors.month || info.fieldErrors.group || info.message)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogHeader>
        <DialogTitle>New payroll</DialogTitle>
        <DialogDescription>PeopleDesk finds the employees and calculates their pay. Only a month that is over can be paid.</DialogDescription>
      </DialogHeader>
      <DialogBody className="flex min-h-0 flex-1 flex-col gap-4">
        {error ? <Alert variant="danger">{error}</Alert> : null}
        <FormField id="payroll-month" label="Month" required>
          <Input type="month" max={lastMonth()} value={month} onChange={(event) => setMonth(event.target.value)} {...fieldA11y('payroll-month')} />
        </FormField>
        {isSuperAdmin ? (
          <FormField id="payroll-group" label="Who is paid" required>
            <NativeSelect value={group} onChange={(event) => setGroup(event.target.value)} {...fieldA11y('payroll-group')}>
              {Object.entries(GROUP_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        ) : null}
      </DialogBody>
      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={createState.isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={createState.isLoading}>
          {createState.isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
          Create payroll
        </Button>
      </DialogFooter>
    </form>
  )
}

export function CreateRunDialog({ open, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>{open ? <CreateForm onClose={() => onOpenChange(false)} /> : null}</DialogContent>
    </Dialog>
  )
}
