// Main purpose: dialog to assign or remove the head of a department.
// Set or remove the head of one department (PATCH /api/departments/:id/head).
// Only users with departments:manage (Super Admin and HR) open this dialog.
//
// Who can be chosen? The backend allows only an employee who:
//   - belongs to THIS department,
//   - is active (job status Active and the record is active),
//   - is Full-time (Part-time, Contract and Intern cannot be heads), and
//   - has the login role Department Head.
// The list below shows only those people. The backend checks the same rules
// again, so its error message is shown if something changed in the meantime.
// A department has at most one head: choosing another person replaces the head.
import { Loader2Icon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormField } from '@/components/FormField'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { NativeSelect } from '@/components/ui/input'
import { useListEmployeesQuery } from '@/features/employees/employeesApi'
import { normalizeError } from '@/lib/apiError'
import { fullName } from '@/lib/format'
import { canBeDepartmentHead } from '@/lib/permissions'
import { useSetDepartmentHeadMutation } from './departmentsApi'

// true if this employee may be the head of the department (the backend's rules).
function canBeHead(employee, departmentId) {
  if (!employee.department || employee.department.id !== departmentId) {
    return false
  }
  if (employee.employmentStatus !== 'active' || !employee.isActive) {
    return false
  }
  // Only Full-time employees can be department heads.
  if (!canBeDepartmentHead(employee.employmentType)) {
    return false
  }
  if (!employee.account || !employee.account.role) {
    return false
  }
  return employee.account.role.key === 'department_head'
}

function HeadForm({ department, onDone, onCancel }) {
  const [setHead, setHeadState] = useSetDepartmentHeadMutation()
  const [formError, setFormError] = useState(null)

  // The current head's id ('' = no head yet).
  let currentHeadId = ''
  if (department.head) {
    currentHeadId = department.head.id
  }
  // Tracks the employee selected in the dropdown.
  const [chosenId, setChosenId] = useState(currentHeadId)

  // The active employees of this department (at most 100, the page limit).
  const employees = useListEmployeesQuery({ departmentId: department.id, employmentStatus: 'active', limit: 100, sort: 'employeeCode' })

  // Only the people who may be head.
  const candidates = []
  if (employees.data) {
    for (const employee of employees.data.items) {
      if (canBeHead(employee, department.id)) {
        candidates.push(employee)
      }
    }
  }

  // Saves the chosen head (employeeId), or removes the head (null).
  async function save(employeeId) {
    setFormError(null)
    try {
      await setHead({ id: department.id, employeeId: employeeId }).unwrap()
      if (employeeId === null) {
        toast.success('Department head removed', { description: department.name + ' has no head now.' })
      } else {
        toast.success('Department head saved')
      }
      onDone()
    } catch (error) {
      const problem = normalizeError(error)
      // The backend's reason, e.g. "The head must be an active employee".
      if (problem.fieldErrors.employeeId) {
        setFormError(problem.fieldErrors.employeeId)
      } else {
        setFormError(problem.message)
      }
    }
  }

  // Which button shows a spinner: the one that was clicked last.
  const busy = setHeadState.isLoading
  let clickedRemove = false
  if (setHeadState.originalArgs && setHeadState.originalArgs.employeeId === null) {
    clickedRemove = true
  }

  // Save is possible only when a different person is chosen.
  const canSave = chosenId !== '' && chosenId !== currentHeadId && department.isActive

  // Chooses what the dialog body shows: loading, error, no candidates or the dropdown.
  let content
  if (employees.isLoading) {
    content = <p className="text-sm text-muted-foreground">Loading the employees of this department…</p>
  } else if (employees.isError) {
    content = <Alert variant="danger">{normalizeError(employees.error).message}</Alert>
  } else if (candidates.length === 0) {
    content = (
      <p className="text-sm text-muted-foreground">
        Nobody in {department.name} can be head yet. The head must be an active, Full-time employee of this department whose login role is Department Head
        (the Super Admin chooses the login role on the employee's record).
      </p>
    )
  } else {
    content = (
      <FormField id="department-head" label="Department head" hint="An active, Full-time employee of this department with the Department Head login role">
        <NativeSelect id="department-head" aria-describedby="department-head-hint" value={chosenId} onChange={(event) => setChosenId(event.target.value)} disabled={busy}>
          {currentHeadId === '' ? <option value="">Select…</option> : null}
          {candidates.map((employee) => (
            <option key={employee.id} value={employee.id}>
              {'#' + employee.employeeCode + ' ' + fullName(employee)}
            </option>
          ))}
        </NativeSelect>
      </FormField>
    )
  }

  // The current head's name, shown above the choice.
  let currentText = 'No head yet.'
  if (department.head) {
    currentText = 'Current head: ' + fullName(department.head) + ' (#' + department.head.employeeCode + ')'
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Head of {department.name}</DialogTitle>
        <DialogDescription>The head can assign and review Team Tasks for this department's employees.</DialogDescription>
      </DialogHeader>
      <DialogBody className="flex flex-col gap-4">
        {formError ? <Alert variant="danger">{formError}</Alert> : null}
        <p className="text-sm">{currentText}</p>
        {/* The backend gives a new head only to an active department. */}
        {!department.isActive ? <Alert variant="warning">This department is inactive, so it cannot get a new head. You can still remove the current head.</Alert> : null}
        {content}
      </DialogBody>
      <DialogFooter>
        {/* Offers removal only when a head exists, then cancel and save. */}
        {department.head ? (
          <Button variant="outline" className="sm:mr-auto" onClick={() => save(null)} disabled={busy}>
            {busy && clickedRemove ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
            Remove head
          </Button>
        ) : null}
        <Button variant="outline" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button onClick={() => save(chosenId)} disabled={busy || !canSave}>
          {busy && !clickedRemove ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
          Save head
        </Button>
      </DialogFooter>
    </>
  )
}

// department: the department whose head is set; null = the dialog is closed.
export function DepartmentHeadDialog({ department, onOpenChange }) {
  return (
    <Dialog open={Boolean(department)} onOpenChange={onOpenChange}>
      <DialogContent>
        {/* Mounts the form only for an open dialog and resets it per department. */}
        {department ? <HeadForm key={department.id} department={department} onDone={() => onOpenChange(false)} onCancel={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  )
}
