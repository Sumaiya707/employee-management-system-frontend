// Main purpose: dialog form to create or edit a designation.
// Create (POST /api/designations) or edit (PATCH /api/designations/:id) a designation.
// A new designation is always active; the list page activates/deactivates it.
// An ordinary designation belongs to one active department. "Company level" (sent
// as department null) is for a position of the whole company, such as Chief
// Executive Officer. The same name may exist in different departments, but only
// once in the same department (and once at company level).
// While employees use a designation its department cannot change (the backend
// refuses it), so the department dropdown is locked; renaming is still allowed.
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
import { Input, NativeSelect, Textarea } from '@/components/ui/input'
import { useListDepartmentsQuery } from '@/features/departments/departmentsApi'
import { applyFieldErrors, normalizeError } from '@/lib/apiError'
import { fieldA11y } from '@/lib/form'
import { useCreateDesignationMutation, useUpdateDesignationMutation } from './designationsApi'

// The value of the "Company level" choice in the department dropdown.
const COMPANY_LEVEL = 'company'

// The same rules as the backend's designation.validators.js.
const schema = z.object({
  // A department id, or 'company' for a company-level designation.
  department: z.string().min(1, 'Select a department or Company level'),
  name: z.string().trim().min(2, 'Designation name must be at least 2 characters').max(100, 'Designation name must be at most 100 characters'),
  description: z.string().trim().max(300, 'Description must be at most 300 characters'),
})

function DesignationForm({ designation, onDone, onCancel }) {
  const isEdit = Boolean(designation)
  const [createDesignation] = useCreateDesignationMutation()
  const [updateDesignation] = useUpdateDesignationMutation()
  const [formError, setFormError] = useState(null)
  // Only active departments can receive a designation.
  const departments = useListDepartmentsQuery({ status: 'active', limit: 100, sort: 'name' })

  // Sets the starting values and labels for create or edit mode.
  let startValues = { department: '', name: '', description: '' }
  let title = 'New designation'
  let submitText = 'Create designation'
  if (isEdit) {
    // No department means a company-level designation.
    let departmentId = COMPANY_LEVEL
    if (designation.department) {
      departmentId = designation.department.id
    }
    startValues = { department: departmentId, name: designation.name, description: designation.description || '' }
    title = 'Edit ' + designation.name
    submitText = 'Save changes'
  }

  // The department dropdown is locked while employees have this designation.
  const departmentLocked = isEdit && designation.employeeCount > 0
  let departmentHint
  if (departmentLocked) {
    departmentHint = 'Employees have this designation, so its department cannot change.'
  } else if (departments.isError) {
    departmentHint = 'Departments could not be loaded.'
  }

  // The department choices: the active departments, plus the designation's own
  // department if it is not in that list (e.g. it became inactive).
  const departmentOptions = []
  if (departments.data) {
    for (const department of departments.data.items) {
      departmentOptions.push({ id: department.id, name: department.name })
    }
  }
  if (isEdit && designation.department) {
    const own = designation.department
    const listed = departmentOptions.some((option) => option.id === own.id)
    if (!listed) {
      departmentOptions.push({ id: own.id, name: own.isActive ? own.name : own.name + ' (inactive)' })
    }
  }

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, dirtyFields, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: startValues })

  // Saves the designation and shows a success or error message.
  async function onSubmit(values) {
    setFormError(null)
    // The backend expects null for "Company level".
    let department = values.department
    if (department === COMPANY_LEVEL) {
      department = null
    }
    try {
      if (isEdit) {
        // PATCH sends only the fields that were changed.
        const changes = {}
        for (const key of Object.keys(dirtyFields)) {
          changes[key] = values[key]
        }
        if ('department' in changes) {
          changes.department = department
        }
        if (Object.keys(changes).length === 0) {
          onDone()
          return
        }
        await updateDesignation({ id: designation.id, changes: changes }).unwrap()
        toast.success('Designation updated')
      } else {
        const created = await createDesignation({ ...values, department: department }).unwrap()
        toast.success('Designation created', { description: created.name + ' can now be assigned to employees.' })
      }
      onDone()
    } catch (error) {
      // Puts backend field errors under the matching inputs, or shows a form error.
      const problem = normalizeError(error)
      const shown = applyFieldErrors(problem.fieldErrors, setError, ['department', 'name', 'description'])
      if (!shown) {
        setFormError(problem.message)
      }
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>Designations are official job positions. Each one belongs to one department, or to the whole company (Company level).</DialogDescription>
      </DialogHeader>
      <DialogBody className="flex flex-col gap-4">
        {/* Error alert and the form fields. */}
        {formError ? <Alert variant="danger">{formError}</Alert> : null}
        <FormField id="designation-department" label="Department" error={errors.department && errors.department.message} hint={departmentHint} required>
          {departmentLocked ? (
            // Locked: only shown as text. The form keeps the department it started
            // with, and an unchanged field is not sent with PATCH.
            <Input
              {...fieldA11y('designation-department', undefined, departmentHint)}
              value={designation.department ? designation.department.name : 'Company level (no department)'}
              disabled
              readOnly
            />
          ) : (
            <NativeSelect {...fieldA11y('designation-department', errors.department, departmentHint)} {...register('department')}>
              <option value="">{departments.isLoading ? 'Loading departments…' : 'Select a department…'}</option>
              <option value={COMPANY_LEVEL}>Company level (no department)</option>
              {departmentOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </NativeSelect>
          )}
        </FormField>
        <FormField id="designation-name" label="Designation name" error={errors.name && errors.name.message} required>
          <Input autoComplete="off" {...fieldA11y('designation-name', errors.name)} {...register('name')} />
        </FormField>
        <FormField id="designation-description" label="Description" error={errors.description && errors.description.message}>
          <Textarea rows={3} {...fieldA11y('designation-description', errors.description)} {...register('description')} />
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

// designation: null → create; a designation object → edit.
export function DesignationFormDialog({ open, designation, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {/* Mounts the form only while the dialog is open, with fresh state. */}
        {open ? (
          <DesignationForm
            key={designation ? designation.id : 'new'}
            designation={designation}
            onDone={() => onOpenChange(false)}
            onCancel={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
