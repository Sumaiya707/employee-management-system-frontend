// The form for a new workplace report, and for editing one while it is New.
//   report = null  -> new report (with attachments)
//   report = {...} -> edit that report (the reporting mode cannot change;
//                     attachments are managed on the report details page)
// The backend checks every rule again when the form is sent.
import { EyeOffIcon, Loader2Icon, UserRoundIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormField } from '@/components/FormField'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input, NativeSelect, Textarea } from '@/components/ui/input'
import { normalizeError } from '@/lib/apiError'
import { todayInBangladesh } from '@/lib/calendarDates'
import { cn } from '@/lib/utils'
import { AttachmentPicker } from './AttachmentPicker'
import { CATEGORIES, DANGER_WARNING } from './reportOptions'
import { useCreateReportMutation, useUpdateMyReportMutation, useUploadAttachmentMutation } from './workplaceReportsApi'

// Latest allowed incident date: today in the company time zone (as the backend checks)
// This is the incident date only, never the report's submission date.
function todayText() {
  return todayInBangladesh()
}

// Starting values: empty for a new report, saved values when editing
function startingValues(report) {
  if (!report) {
    // Nothing is preselected: mode, category and danger start empty
    return {
      reportingMode: '',
      category: '',
      description: '',
      dateUnknown: false,
      incidentDate: '',
      incidentPeriod: '',
      incidentTime: '',
      incidentLocation: '',
      personType: 'none',
      personDescription: '',
      immediateDanger: '',
    }
  }
  let immediateDanger = 'no'
  if (report.immediateDanger) {
    immediateDanger = 'yes'
  }
  return {
    reportingMode: report.reportingMode,
    category: report.category,
    description: report.description,
    dateUnknown: !report.incidentDate,
    incidentDate: report.incidentDate || '',
    incidentPeriod: report.incidentPeriod || '',
    incidentTime: report.incidentTime || '',
    incidentLocation: report.incidentLocation || '',
    personType: report.personInvolved.type,
    personDescription: report.personInvolved.description || '',
    immediateDanger: immediateDanger,
  }
}

// Check required fields before sending the form
// Returns an object with one message per wrong field.
function validateForm(values) {
  const errors = {}
  if (!values.reportingMode) {
    errors.reportingMode = 'Please choose Identified or Anonymous.'
  }
  if (!values.category) {
    errors.category = 'Please choose a category.'
  }
  if (values.description.trim().length < 10) {
    errors.description = 'Please describe what happened (at least 10 characters).'
  }
  if (values.dateUnknown && values.incidentPeriod.trim().length < 2) {
    errors.incidentPeriod = 'Please give an approximate date, e.g. "Early November 2026".'
  }
  if (!values.dateUnknown && !values.incidentDate) {
    errors.incidentDate = 'Please choose the incident date.'
  }
  if (!values.dateUnknown && values.incidentDate > todayText()) {
    errors.incidentDate = 'The incident date cannot be in the future.'
  }
  if (values.personType === 'external' && !values.personDescription.trim()) {
    errors.personDescription = 'Please describe the person involved.'
  }
  if (!values.immediateDanger) {
    errors.immediateDanger = 'Please answer Yes or No.'
  }
  return errors
}

// Turn the form values into the backend's report fields
function toReportFields(values) {
  // Exactly one of the exact date and the approximate period is sent
  let incidentDate = values.incidentDate
  let incidentPeriod = null
  if (values.dateUnknown) {
    incidentDate = null
    incidentPeriod = values.incidentPeriod.trim()
  }
  let personInvolved = { type: 'none', description: null }
  if (values.personType === 'external') {
    personInvolved = { type: 'external', description: values.personDescription.trim() }
  }
  return {
    category: values.category,
    description: values.description.trim(),
    incidentDate: incidentDate,
    incidentPeriod: incidentPeriod,
    incidentTime: values.incidentTime || null,
    incidentLocation: values.incidentLocation.trim() || null,
    personInvolved: personInvolved,
    immediateDanger: values.immediateDanger === 'yes',
  }
}

// One large choice card for Identified or Anonymous
function ModeCard({ selected, onSelect, icon: Icon, title, text, disabled }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        'flex flex-1 items-start gap-3 rounded-lg border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60',
        selected ? 'border-accent bg-accent-soft' : 'hover:bg-muted',
      )}
    >
      <Icon className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden="true" />
      <span>
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-xs text-muted-foreground">{text}</span>
      </span>
    </button>
  )
}

// files / setFiles come from ReportFormDialog, which frees the previews on close
function ReportForm({ report, files, setFiles, onClose }) {
  const isEditing = Boolean(report)
  const [values, setValues] = useState(startingValues(report))
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [isSaving, setIsSaving] = useState(false)

  const [createReport] = useCreateReportMutation()
  const [updateMyReport] = useUpdateMyReportMutation()
  const [uploadAttachment] = useUploadAttachmentMutation()

  // Update one form field when the user types
  function setValue(name, value) {
    setValues({ ...values, [name]: value })
  }

  // Upload selected attachments to the submitted report
  // A failed file does not undo the saved report.
  async function uploadChosenFiles(reportId) {
    const failed = []
    for (const item of files) {
      try {
        await uploadAttachment({ reportId: reportId, file: item.file }).unwrap()
      } catch (error) {
        failed.push(item.file.name + ' (' + normalizeError(error).message + ')')
      }
    }
    return failed
  }

  // Submit employee report details to the backend
  async function handleSubmit(event) {
    event.preventDefault()
    setFormError(null)
    const foundErrors = validateForm(values)
    setErrors(foundErrors)
    if (Object.keys(foundErrors).length > 0) {
      return
    }

    setIsSaving(true)
    try {
      if (isEditing) {
        // Save edited details of the employee's report
        await updateMyReport({ id: report.id, changes: toReportFields(values) }).unwrap()
        toast.success('Your report was updated')
      } else {
        // Create the report first, then upload its files
        const fields = toReportFields(values)
        fields.reportingMode = values.reportingMode
        const created = await createReport(fields).unwrap()
        const failed = await uploadChosenFiles(created.id)
        if (failed.length > 0) {
          toast.warning('Report submitted, but a file was not uploaded', {
            description: failed.join('; ') + '. You can add it from the report details while it is New.',
          })
        } else {
          toast.success('Your report was submitted to HR')
        }
      }
      onClose()
    } catch (error) {
      // Show the backend's field messages next to the fields
      const problem = normalizeError(error)
      setErrors(problem.fieldErrors)
      setFormError(problem.message)
    }
    setIsSaving(false)
  }

  return (
    // Fill the dialog's height: the fields scroll, the buttons stay visible
    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogHeader>
        <DialogTitle>{isEditing ? 'Edit report' : 'Report a workplace concern'}</DialogTitle>
        <DialogDescription>Your report goes directly to HR. You can follow it and message HR in My Reports.</DialogDescription>
      </DialogHeader>
      <DialogBody className="flex flex-col gap-5">
        {formError ? <Alert variant="danger">{formError}</Alert> : null}

        {/* Reporting mode: chosen by the employee, never preselected */}
        <FormField id="reportingMode" label="How do you want to report?" error={errors.reportingMode} required>
          <div role="radiogroup" aria-label="Reporting mode" className="flex flex-col gap-2 sm:flex-row">
            <ModeCard
              icon={UserRoundIcon}
              title="Identified"
              text="HR will see your name and may contact you."
              selected={values.reportingMode === 'identified'}
              onSelect={() => setValue('reportingMode', 'identified')}
              disabled={isEditing}
            />
            <ModeCard
              icon={EyeOffIcon}
              title="Anonymous"
              text="HR will not see your name. You can still message HR from My Reports."
              selected={values.reportingMode === 'anonymous'}
              onSelect={() => setValue('reportingMode', 'anonymous')}
              disabled={isEditing}
            />
          </div>
        </FormField>
        {isEditing ? <p className="-mt-3 text-xs text-muted-foreground">The reporting mode cannot be changed after submission.</p> : null}

        <FormField id="category" label="Category" error={errors.category} required>
          <NativeSelect id="category" value={values.category} onChange={(event) => setValue('category', event.target.value)}>
            <option value="">Select…</option>
            {CATEGORIES.map((category) => (
              <option key={category.value} value={category.value}>
                {category.label}
              </option>
            ))}
          </NativeSelect>
        </FormField>

        {/* Immediate danger: Yes shows the emergency warning */}
        <FormField id="immediateDanger" label="Is anyone in immediate danger?" error={errors.immediateDanger} required>
          <div role="radiogroup" aria-label="Immediate danger" className="flex gap-2">
            <Button variant={values.immediateDanger === 'yes' ? 'destructive' : 'outline'} role="radio" aria-checked={values.immediateDanger === 'yes'} onClick={() => setValue('immediateDanger', 'yes')}>
              Yes
            </Button>
            <Button variant={values.immediateDanger === 'no' ? 'default' : 'outline'} role="radio" aria-checked={values.immediateDanger === 'no'} onClick={() => setValue('immediateDanger', 'no')}>
              No
            </Button>
          </div>
        </FormField>
        {values.immediateDanger === 'yes' ? (
          <Alert variant="danger" live>
            {DANGER_WARNING}
          </Alert>
        ) : null}

        {/* When it happened: exact date, or an approximate period */}
        <div className="flex flex-col gap-3">
          {values.dateUnknown ? (
            <FormField id="incidentPeriod" label="Approximate date or period" error={errors.incidentPeriod} required>
              <Input id="incidentPeriod" maxLength={100} placeholder="e.g. Early November 2026" value={values.incidentPeriod} onChange={(event) => setValue('incidentPeriod', event.target.value)} />
            </FormField>
          ) : (
            <FormField id="incidentDate" label="Incident date" error={errors.incidentDate} required>
              <Input id="incidentDate" type="date" max={todayText()} value={values.incidentDate} onChange={(event) => setValue('incidentDate', event.target.value)} />
            </FormField>
          )}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={values.dateUnknown} onChange={(event) => setValue('dateUnknown', event.target.checked)} />
            I don't remember the exact date
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="incidentTime" label="Time (optional)" error={errors.incidentTime}>
            <Input id="incidentTime" type="time" value={values.incidentTime} onChange={(event) => setValue('incidentTime', event.target.value)} />
          </FormField>
          <FormField id="incidentLocation" label="Location (optional)" error={errors.incidentLocation}>
            <Input id="incidentLocation" maxLength={200} value={values.incidentLocation} onChange={(event) => setValue('incidentLocation', event.target.value)} />
          </FormField>
        </div>

        <FormField id="description" label="What happened?" error={errors.description} required>
          <Textarea id="description" rows={5} maxLength={5000} value={values.description} onChange={(event) => setValue('description', event.target.value)} />
        </FormField>

        {/* Person involved: nobody named, or someone outside PeopleDesk */}
        <FormField id="personType" label="Person involved (optional)">
          <NativeSelect id="personType" value={values.personType} onChange={(event) => setValue('personType', event.target.value)}>
            <option value="none">None / I prefer not to say</option>
            <option value="external">Someone outside PeopleDesk (describe below)</option>
          </NativeSelect>
        </FormField>
        {values.personType === 'external' ? (
          <FormField id="personDescription" label="Describe the person" error={errors.personDescription} required>
            <Textarea id="personDescription" rows={2} maxLength={300} value={values.personDescription} onChange={(event) => setValue('personDescription', event.target.value)} />
          </FormField>
        ) : null}

        {/* Attachments are chosen here only for a new report */}
        {!isEditing ? <AttachmentPicker files={files} onChange={setFiles} disabled={isSaving} /> : null}
        {!isEditing && values.reportingMode === 'anonymous' ? (
          <Alert variant="warning">Photos and documents can contain hidden details such as your name or location. Remove them before uploading if you want to stay anonymous.</Alert>
        ) : null}
      </DialogBody>
      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
          {isEditing ? 'Save changes' : 'Submit report'}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function ReportFormDialog({ open, onOpenChange, report }) {
  // Files chosen for a new report: list of { file, previewUrl }
  const [files, setFiles] = useState([])

  // Free image previews whenever the dialog closes
  // Covers Cancel, Submit, the X button and Escape.
  function handleOpenChange(isOpen) {
    if (!isOpen) {
      for (const item of files) {
        if (item.previewUrl) {
          URL.revokeObjectURL(item.previewUrl)
        }
      }
      setFiles([])
    }
    onOpenChange(isOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl">
        {open ? <ReportForm report={report} files={files} setFiles={setFiles} onClose={() => handleOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  )
}
