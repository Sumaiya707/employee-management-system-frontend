// Create (POST /api/events) or edit (PATCH /api/events/:id) a company event,
// including its cover image. HR and the Super Admin only (the backend checks this too).
//
// Cover image: "Choose image" / "Replace image" picks a file (JPG, PNG or WebP,
// at most 2 MB) and shows a preview; "Remove image" takes the cover away. Nothing
// is sent until Save: first the event is saved, then the cover is uploaded or
// removed (PUT / DELETE /api/events/:id/cover), the same way as profile photos.
import { zodResolver } from '@hookform/resolvers/zod'
import { ImageIcon, Loader2Icon, Trash2Icon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { FormField } from '@/components/FormField'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input, NativeSelect, Textarea } from '@/components/ui/input'
import { applyFieldErrors, normalizeError } from '@/lib/apiError'
import { todayInBangladesh } from '@/lib/calendarDates'
import { fieldA11y } from '@/lib/form'
import { EventCover } from './EventCover'
import { coverAddress, EVENT_CATEGORIES } from './eventCategories'
import { useCreateEventMutation, useRemoveEventCoverMutation, useUpdateEventMutation, useUploadEventCoverMutation } from './eventsApi'

const FIELDS = ['title', 'description', 'date', 'startTime', 'endTime', 'location', 'category', 'registrationEnabled']

// The cover rules (the backend checks them again; these give a quick, clear message).
const COVER_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_COVER_BYTES = 2 * 1024 * 1024 // 2 MB

// The same rules as the backend's event.validators.js.
// An event is on one day, so the end time must be after the start time.
const TIME_RULE = /^([01]\d|2[0-3]):[0-5]\d$/
const schema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(150, 'Title must be at most 150 characters'),
    description: z.string().trim().min(1, 'Description is required').max(5000, 'Description must be at most 5000 characters'),
    date: z.string().min(1, 'Date is required'),
    startTime: z.string().regex(TIME_RULE, 'Start time is required'),
    endTime: z.string().regex(TIME_RULE, 'End time is required'),
    location: z.string().trim().min(2, 'Location must be at least 2 characters').max(200, 'Location must be at most 200 characters'),
    category: z.string().min(1, 'Category is required'),
    registrationEnabled: z.boolean(),
  })
  .refine((values) => values.endTime > values.startTime, { message: 'End time must be after the start time', path: ['endTime'] })

function EventForm({ event, onDone, onCancel }) {
  const isEdit = Boolean(event)
  const [createEvent] = useCreateEventMutation()
  const [updateEvent] = useUpdateEventMutation()
  const [uploadCover] = useUploadEventCoverMutation()
  const [removeCover] = useRemoveEventCoverMutation()
  const [formError, setFormError] = useState(null)

  // The cover: a newly chosen file (and its preview address), or "remove the current one".
  const fileInputRef = useRef(null)
  const [coverFile, setCoverFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [removeCurrentCover, setRemoveCurrentCover] = useState(false)

  // Free the preview's memory when it is replaced or the dialog closes.
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  let startValues = {
    title: '',
    description: '',
    date: todayInBangladesh(),
    startTime: '10:00',
    endTime: '11:00',
    location: '',
    category: 'office',
    registrationEnabled: false,
  }
  if (isEdit) {
    startValues = {
      title: event.title,
      description: event.description,
      date: event.date,
      startTime: event.startTime,
      endTime: event.endTime,
      location: event.location,
      category: event.category,
      registrationEnabled: event.registrationEnabled,
    }
  }

  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, dirtyFields, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: startValues })
  // The category chosen right now (the preview picture follows it).
  const category = useWatch({ control, name: 'category' })

  // What the preview shows: the new file, else the current cover (unless it will be removed).
  const hasCurrentCover = isEdit && Boolean(event.coverUpdatedAt) && !removeCurrentCover
  let previewSrc = null
  if (previewUrl) {
    previewSrc = previewUrl
  } else if (hasCurrentCover) {
    previewSrc = coverAddress(event)
  }

  function handleFileChosen(changeEvent) {
    const file = changeEvent.target.files[0]
    // Empty the input, so choosing the same file again also works.
    changeEvent.target.value = ''
    if (!file) {
      return
    }
    if (!COVER_TYPES.includes(file.type)) {
      toast.error('Image not added', { description: 'Please choose a JPG, PNG or WebP image.' })
      return
    }
    if (file.size > MAX_COVER_BYTES) {
      toast.error('Image not added', { description: 'The cover image must be at most 2 MB.' })
      return
    }
    setCoverFile(file)
    setPreviewUrl(URL.createObjectURL(file))
    setRemoveCurrentCover(false)
  }

  function handleRemoveCover() {
    setCoverFile(null)
    setPreviewUrl(null)
    if (isEdit && event.coverUpdatedAt) {
      setRemoveCurrentCover(true)
    }
  }

  async function save(values) {
    setFormError(null)
    // The saved event's id (for the cover upload below).
    let eventId
    try {
      if (isEdit) {
        eventId = event.id
        // PATCH sends only the changed fields (nothing, if only the cover changed).
        const changes = {}
        for (const key of Object.keys(dirtyFields)) {
          changes[key] = values[key]
        }
        if (Object.keys(changes).length > 0) {
          await updateEvent({ id: event.id, changes: changes }).unwrap()
        }
      } else {
        const created = await createEvent(values).unwrap()
        eventId = created.id
      }
    } catch (error) {
      const problem = normalizeError(error)
      const shown = applyFieldErrors(problem.fieldErrors, setError, FIELDS)
      if (!shown) {
        setFormError(problem.message)
      }
      return
    }

    // The event is saved. Now the cover; if that fails, the event stays saved
    // and the message says so (the cover can be added again with Edit).
    try {
      if (coverFile) {
        await uploadCover({ id: eventId, file: coverFile }).unwrap()
      } else if (removeCurrentCover) {
        await removeCover(eventId).unwrap()
      }
      toast.success(isEdit ? 'Event saved' : 'Event created')
    } catch (error) {
      toast.error('The event was saved, but the cover image was not', { description: normalizeError(error).message })
    }
    onDone()
  }

  return (
    // flex + min-h-0 keep the form inside the dialog's height, so the body scrolls
    // and the header and buttons stay visible (the same as LeaveRequestDialog).
    <form onSubmit={handleSubmit(save)} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogHeader>
        <DialogTitle>{isEdit ? 'Edit event' : 'New event'}</DialogTitle>
        <DialogDescription>Every employee can see company events, also in their My Schedule calendar.</DialogDescription>
      </DialogHeader>
      <DialogBody className="flex min-h-0 flex-1 flex-col gap-4">
        {formError ? <Alert variant="danger">{formError}</Alert> : null}

        {/* Cover image: the preview, or the category's icon when there is none. */}
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">Cover image</span>
          <EventCover category={category} src={previewSrc} className="rounded-lg" />
          <div className="flex flex-wrap items-center gap-2">
            <input ref={fileInputRef} type="file" accept={COVER_TYPES.join(',')} className="hidden" onChange={handleFileChosen} />
            <Button variant="outline" size="sm" disabled={isSubmitting} onClick={() => fileInputRef.current.click()}>
              <ImageIcon aria-hidden="true" />
              {previewSrc ? 'Replace image' : 'Choose image'}
            </Button>
            {previewSrc ? (
              <Button variant="ghost" size="sm" disabled={isSubmitting} onClick={handleRemoveCover}>
                <Trash2Icon aria-hidden="true" />
                Remove image
              </Button>
            ) : null}
            <span className="text-xs text-muted-foreground">Optional. JPG, PNG or WebP, at most 2 MB. Without one, the category picture is shown.</span>
          </div>
        </div>

        <FormField id="event-title" label="Title" error={errors.title && errors.title.message} required>
          <Input autoComplete="off" {...fieldA11y('event-title', errors.title)} {...register('title')} />
        </FormField>
        <FormField id="event-category" label="Category" error={errors.category && errors.category.message} required>
          <NativeSelect {...fieldA11y('event-category', errors.category)} {...register('category')}>
            {EVENT_CATEGORIES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="event-description" label="Description" error={errors.description && errors.description.message} required>
          <Textarea rows={4} {...fieldA11y('event-description', errors.description)} {...register('description')} />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField id="event-date" label="Date" error={errors.date && errors.date.message} required>
            <Input type="date" {...fieldA11y('event-date', errors.date)} {...register('date')} />
          </FormField>
          <FormField id="event-start" label="Start time" error={errors.startTime && errors.startTime.message} required>
            <Input type="time" {...fieldA11y('event-start', errors.startTime)} {...register('startTime')} />
          </FormField>
          <FormField id="event-end" label="End time" error={errors.endTime && errors.endTime.message} required>
            <Input type="time" {...fieldA11y('event-end', errors.endTime)} {...register('endTime')} />
          </FormField>
        </div>
        <FormField id="event-location" label="Location" error={errors.location && errors.location.message} required>
          <Input autoComplete="off" {...fieldA11y('event-location', errors.location)} {...register('location')} />
        </FormField>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4" {...register('registrationEnabled')} />
          Allow employees to register
        </label>
        {isEdit && event.registeredCount > 0 ? (
          <p className="text-xs text-muted-foreground">
            {event.registeredCount} registered. Turning registration off keeps them registered; nobody new can register.
          </p>
        ) : null}
      </DialogBody>
      <DialogFooter>
        <Button variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
          {isEdit ? 'Save changes' : 'Create event'}
        </Button>
      </DialogFooter>
    </form>
  )
}

// event: null -> create; an event object -> edit.
export function EventFormDialog({ open, event, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open ? (
          <EventForm key={event ? event.id : 'new'} event={event} onDone={() => onOpenChange(false)} onCancel={() => onOpenChange(false)} />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
