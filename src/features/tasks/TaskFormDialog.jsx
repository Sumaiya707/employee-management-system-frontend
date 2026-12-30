// Main purpose: Opens a form dialog to create a new task or edit an existing one.
// Create a task, or edit one (task given). Managers only.
// The form uses plain useState: one state value per field.
// The backend checks everything again (who may be assigned, the dates).
import { Loader2Icon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input, NativeSelect, Textarea } from '@/components/ui/input'
import { normalizeError } from '@/lib/apiError'
import { todayInBangladesh } from '@/lib/calendarDates'
import { fieldA11y } from '@/lib/form'
import { fullName } from '@/lib/format'
import { TASK_PRIORITY_LABELS } from './taskLabels'
import { useCreateTaskMutation, useListTaskAssigneesQuery, useUpdateTaskMutation } from './tasksApi'

// Checks the form before sending it. Returns { field: message } (empty = all good).
function checkForm(values, isNew) {
  const errors = {}
  if (values.title.trim().length < 3) {
    errors.title = 'Title is required (at least 3 characters)'
  }
  if (!values.assignedTo) {
    errors.assignedTo = 'Select an employee'
  }
  if (!values.dueDate) {
    errors.dueDate = 'Due date is required'
  } else if (isNew && values.dueDate < todayInBangladesh()) {
    errors.dueDate = 'Due date cannot be in the past'
  } else if (values.startDate && values.startDate > values.dueDate) {
    errors.dueDate = 'Due date must be on or after the start date'
  }
  return errors
}

export function TaskFormDialog({ task, onClose }) {
  const isNew = !task
  const assignees = useListTaskAssigneesQuery()
  const [createTask, createState] = useCreateTaskMutation()
  const [updateTask, updateState] = useUpdateTaskMutation()
  const isSaving = createState.isLoading || updateState.isLoading

  // The starting values: empty for a new task, the task's values when editing.
  const [values, setValues] = useState({
    title: task ? task.title : '',
    description: task ? task.description : '',
    assignedTo: task ? task.assignedTo.id : '',
    priority: task ? task.priority : 'medium',
    startDate: task && task.startDate ? task.startDate : '',
    dueDate: task ? task.dueDate : '',
    notes: task ? task.notes : '',
  })
  const [errors, setErrors] = useState({})

  // Changes one field and clears its error.
  function setField(name, value) {
    setValues({ ...values, [name]: value })
    setErrors({ ...errors, [name]: undefined })
  }

  // Validates the form and sends the task to the server.
  async function handleSubmit(event) {
    event.preventDefault()
    const problems = checkForm(values, isNew)
    setErrors(problems)
    if (Object.keys(problems).length > 0) {
      return
    }

    const body = {
      title: values.title.trim(),
      description: values.description.trim(),
      assignedTo: values.assignedTo,
      priority: values.priority,
      startDate: values.startDate || null,
      dueDate: values.dueDate,
      notes: values.notes.trim(),
    }
    try {
      if (isNew) {
        await createTask(body).unwrap()
        toast.success('Task assigned')
      } else {
        await updateTask({ id: task.id, body: body }).unwrap()
        toast.success('Task updated')
      }
      onClose()
    } catch (error) {
      // Field errors from the backend go next to their fields.
      const problem = normalizeError(error)
      setErrors(problem.fieldErrors)
      toast.error(isNew ? 'Task not created' : 'Task not saved', { description: problem.message })
    }
  }

  // The people in the "Assign to" list. When editing, the current person is kept
  // in the list even if they could no longer be chosen for a new task.
  let people = []
  if (assignees.data) {
    people = assignees.data
  }
  if (task && !people.some((person) => person.id === task.assignedTo.id)) {
    people = [task.assignedTo, ...people]
  }

  // True when editing and the assigned employee has changed.
  const isReassigning = task && values.assignedTo !== task.assignedTo.id

  return (
    <Dialog open onOpenChange={(open) => !open && !isSaving && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{isNew ? 'Create task' : 'Edit task'}</DialogTitle>
          <DialogDescription>{isNew ? 'The employee is notified as soon as the task is created.' : 'Only the details you change are saved.'}</DialogDescription>
        </DialogHeader>

        {/* flex + min-h-0: on small screens only the fields scroll, the buttons stay visible. */}
        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-col">
          <DialogBody className="grid gap-4 sm:grid-cols-2">
            <FormField id="taskTitle" label="Title" required error={errors.title} className="sm:col-span-2">
              <Input {...fieldA11y('taskTitle', errors.title)} maxLength={150} value={values.title} onChange={(event) => setField('title', event.target.value)} />
            </FormField>

            <FormField id="taskAssignee" label="Assign to" required error={errors.assignedTo} className="sm:col-span-2" hint={isReassigning ? 'The task starts again from Assigned for the new person.' : undefined}>
              <NativeSelect
                {...fieldA11y('taskAssignee', errors.assignedTo, isReassigning ? 'hint' : undefined)}
                value={values.assignedTo}
                onChange={(event) => setField('assignedTo', event.target.value)}
                disabled={assignees.isLoading}
              >
                <option value="">{assignees.isLoading ? 'Loading…' : 'Select an employee'}</option>
                {people.map((person) => (
                  <option key={person.id} value={person.id}>
                    {fullName(person) + ' (#' + person.employeeCode + ')' + (person.department ? ' · ' + person.department.name : '')}
                  </option>
                ))}
              </NativeSelect>
            </FormField>

            <FormField id="taskPriority" label="Priority" required>
              <NativeSelect id="taskPriority" value={values.priority} onChange={(event) => setField('priority', event.target.value)}>
                {Object.keys(TASK_PRIORITY_LABELS).map((key) => (
                  <option key={key} value={key}>
                    {TASK_PRIORITY_LABELS[key]}
                  </option>
                ))}
              </NativeSelect>
            </FormField>

            <div className="hidden sm:block" />

            <FormField id="taskStart" label="Start date" error={errors.startDate}>
              <Input {...fieldA11y('taskStart', errors.startDate)} type="date" value={values.startDate} onChange={(event) => setField('startDate', event.target.value)} />
            </FormField>

            <FormField id="taskDue" label="Due date" required error={errors.dueDate}>
              <Input {...fieldA11y('taskDue', errors.dueDate)} type="date" value={values.dueDate} onChange={(event) => setField('dueDate', event.target.value)} />
            </FormField>

            <FormField id="taskDescription" label="Instructions" error={errors.description} className="sm:col-span-2">
              <Textarea
                {...fieldA11y('taskDescription', errors.description)}
                rows={4}
                maxLength={2000}
                placeholder="What should be done?"
                value={values.description}
                onChange={(event) => setField('description', event.target.value)}
              />
            </FormField>

            <FormField id="taskNotes" label="Additional notes" error={errors.notes} className="sm:col-span-2">
              <Textarea {...fieldA11y('taskNotes', errors.notes)} rows={2} maxLength={1000} value={values.notes} onChange={(event) => setField('notes', event.target.value)} />
            </FormField>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
              {isNew ? 'Create task' : 'Save changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
