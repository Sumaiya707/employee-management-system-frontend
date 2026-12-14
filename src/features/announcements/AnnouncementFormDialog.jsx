// Create (POST /api/announcements) or edit (PATCH /api/announcements/:id) an announcement.
// Buttons:
//   new or draft      -> "Save as draft" (employees do not see it) and "Publish"
//   already published -> "Save changes" only (there is no going back to draft)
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
import { Input, Textarea } from '@/components/ui/input'
import { applyFieldErrors, normalizeError } from '@/lib/apiError'
import { fieldA11y } from '@/lib/form'
import { useCreateAnnouncementMutation, useUpdateAnnouncementMutation } from './announcementsApi'

const FIELDS = ['title', 'description', 'publishDate', 'expiryDate', 'isImportant']

// The same rules as the backend's announcement.validators.js.
// expiryDate is '' when it is left empty (= never expires).
const schema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(150, 'Title must be at most 150 characters'),
    description: z.string().trim().min(1, 'Description is required').max(5000, 'Description must be at most 5000 characters'),
    publishDate: z.string().min(1, 'Publish date is required'),
    expiryDate: z.string(),
    isImportant: z.boolean(),
  })
  .refine((values) => !values.expiryDate || values.expiryDate >= values.publishDate, {
    message: 'Expiry date must be on or after the publish date',
    path: ['expiryDate'],
  })

// Today as "YYYY-MM-DD" on this computer (en-CA writes dates that way).
function todayText() {
  return new Date().toLocaleDateString('en-CA')
}

function AnnouncementForm({ announcement, onDone, onCancel }) {
  const isEdit = Boolean(announcement)
  const isPublished = isEdit && announcement.status === 'published'
  const [createAnnouncement] = useCreateAnnouncementMutation()
  const [updateAnnouncement] = useUpdateAnnouncementMutation()
  const [formError, setFormError] = useState(null)

  let startValues = { title: '', description: '', publishDate: todayText(), expiryDate: '', isImportant: false }
  let title = 'New announcement'
  if (isEdit) {
    startValues = {
      title: announcement.title,
      description: announcement.description,
      publishDate: announcement.publishDate,
      expiryDate: announcement.expiryDate || '',
      isImportant: announcement.isImportant,
    }
    title = 'Edit announcement'
  }

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, dirtyFields, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: startValues })

  // status: 'draft' (Save as draft), 'published' (Publish), or null (Save changes).
  async function save(values, status) {
    setFormError(null)
    try {
      if (isEdit) {
        // PATCH sends only the changed fields, plus status when a draft is published.
        const changes = {}
        for (const key of Object.keys(dirtyFields)) {
          changes[key] = values[key]
        }
        if (changes.expiryDate === '') {
          changes.expiryDate = null
        }
        if (status === 'published') {
          changes.status = 'published'
        }
        if (Object.keys(changes).length === 0) {
          onDone()
          return
        }
        await updateAnnouncement({ id: announcement.id, changes: changes }).unwrap()
        toast.success(status === 'published' ? 'Announcement published' : 'Announcement saved')
      } else {
        await createAnnouncement({ ...values, expiryDate: values.expiryDate || null, status: status }).unwrap()
        toast.success(status === 'published' ? 'Announcement published' : 'Draft saved')
      }
      onDone()
    } catch (error) {
      const problem = normalizeError(error)
      const shown = applyFieldErrors(problem.fieldErrors, setError, FIELDS)
      if (!shown) {
        setFormError(problem.message)
      }
    }
  }

  return (
    // Enter in a text field does the main action: Publish, or Save changes.
    // flex + min-h-0 keep the form inside the dialog's height, so the body scrolls
    // and the header and buttons stay visible (the same as LeaveRequestDialog).
    <form
      onSubmit={handleSubmit((values) => save(values, isPublished ? null : 'published'))}
      noValidate
      className="flex min-h-0 flex-1 flex-col"
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>Published announcements are shown to every employee from the publish date until the expiry date.</DialogDescription>
      </DialogHeader>
      <DialogBody className="flex min-h-0 flex-1 flex-col gap-4">
        {formError ? <Alert variant="danger">{formError}</Alert> : null}
        <FormField id="announcement-title" label="Title" error={errors.title && errors.title.message} required>
          <Input autoComplete="off" {...fieldA11y('announcement-title', errors.title)} {...register('title')} />
        </FormField>
        <FormField id="announcement-description" label="Description" error={errors.description && errors.description.message} required>
          <Textarea rows={6} {...fieldA11y('announcement-description', errors.description)} {...register('description')} />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="announcement-publish" label="Publish date" error={errors.publishDate && errors.publishDate.message} required>
            <Input type="date" {...fieldA11y('announcement-publish', errors.publishDate)} {...register('publishDate')} />
          </FormField>
          <FormField
            id="announcement-expiry"
            label="Expiry date"
            hint="Optional. Leave empty if it never expires."
            error={errors.expiryDate && errors.expiryDate.message}
          >
            <Input type="date" {...fieldA11y('announcement-expiry', errors.expiryDate, true)} {...register('expiryDate')} />
          </FormField>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4" {...register('isImportant')} />
          Important (highlighted for employees)
        </label>
      </DialogBody>
      <DialogFooter>
        <Button variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        {isPublished ? (
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
            Save changes
          </Button>
        ) : (
          <>
            <Button variant="outline" disabled={isSubmitting} onClick={handleSubmit((values) => save(values, 'draft'))}>
              Save as draft
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
              Publish
            </Button>
          </>
        )}
      </DialogFooter>
    </form>
  )
}

// announcement: null -> create; an announcement object -> edit.
export function AnnouncementFormDialog({ open, announcement, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open ? (
          <AnnouncementForm
            key={announcement ? announcement.id : 'new'}
            announcement={announcement}
            onDone={() => onOpenChange(false)}
            onCancel={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
