import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2Icon } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { FormField } from '@/components/FormField'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { applyFieldErrors, normalizeError } from '@/lib/apiError'
import { errorAt, fieldA11y } from '@/lib/form'
import { addressField, emergencyContactField, familyField, familyForApi, familyForForm, requiredPhone } from '@/lib/validation'
import { useUpdateProfileMutation } from './profileApi'

// Same fields and rules as the backend's updateProfileSchema.
// Everything except the phone is optional; it can be completed or changed at any time.
const contactSchema = z.object({
  phone: requiredPhone,
  address: addressField,
  permanentAddress: addressField,
  emergencyContact: emergencyContactField,
  family: familyField,
})

function contactDefaults(employee) {
  const contact = employee.emergencyContact || {}
  return {
    phone: employee.phone || '',
    address: employee.address || '',
    permanentAddress: employee.permanentAddress || '',
    emergencyContact: { name: contact.name || '', phone: contact.phone || '', relationship: contact.relationship || '' },
    family: familyForForm(employee.family),
  }
}

// PATCH /api/profile: own phone, addresses, emergency contact and family information.
// Only changed fields are sent; the job details on the record are managed by HR.
export function ContactForm({ employee }) {
  const [updateProfile, { isLoading }] = useUpdateProfileMutation()
  const [formError, setFormError] = useState(null)
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, dirtyFields, isDirty },
  } = useForm({ resolver: zodResolver(contactSchema), defaultValues: contactDefaults(employee) })

  async function onSubmit(values) {
    setFormError(null)
    const changes = {}
    if (dirtyFields.phone) changes.phone = values.phone
    if (dirtyFields.address) changes.address = values.address
    if (dirtyFields.permanentAddress) changes.permanentAddress = values.permanentAddress
    if (dirtyFields.emergencyContact) changes.emergencyContact = values.emergencyContact
    if (dirtyFields.family) changes.family = familyForApi(values.family)
    try {
      const result = await updateProfile(changes).unwrap()
      reset(contactDefaults(result.data.employee))
      toast.success('Personal information saved')
    } catch (error) {
      const problem = normalizeError(error)
      const shown = applyFieldErrors(problem.fieldErrors, setError, ['phone', 'address', 'permanentAddress', 'emergencyContact', 'family'])
      if (!shown) setFormError(problem.message)
    }
  }

  const fieldError = (path) => errorAt(errors, path)

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      {formError ? <Alert variant="danger">{formError}</Alert> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="phone" label="Phone" error={fieldError('phone')} required>
          <Input type="tel" autoComplete="tel" {...fieldA11y('phone', fieldError('phone'))} {...register('phone')} />
        </FormField>
        <div className="hidden sm:block" />
        <FormField id="address" label="Present address" error={fieldError('address')}>
          <Textarea rows={2} autoComplete="street-address" {...fieldA11y('address', fieldError('address'))} {...register('address')} />
        </FormField>
        <FormField id="permanentAddress" label="Permanent address" error={fieldError('permanentAddress')}>
          <Textarea rows={2} {...fieldA11y('permanentAddress', fieldError('permanentAddress'))} {...register('permanentAddress')} />
        </FormField>
      </div>
      <fieldset className="grid gap-4 rounded-md border p-4 sm:grid-cols-3">
        <legend className="px-1 text-[13px] font-medium">Emergency contact</legend>
        <FormField id="ec-name" label="Name" error={fieldError('emergencyContact.name')}>
          <Input {...fieldA11y('ec-name', fieldError('emergencyContact.name'))} {...register('emergencyContact.name')} />
        </FormField>
        <FormField id="ec-phone" label="Phone" error={fieldError('emergencyContact.phone')}>
          <Input type="tel" {...fieldA11y('ec-phone', fieldError('emergencyContact.phone'))} {...register('emergencyContact.phone')} />
        </FormField>
        <FormField id="ec-relationship" label="Relationship" error={fieldError('emergencyContact.relationship')}>
          <Input {...fieldA11y('ec-relationship', fieldError('emergencyContact.relationship'))} {...register('emergencyContact.relationship')} />
        </FormField>
      </fieldset>
      <fieldset className="grid gap-4 rounded-md border p-4 sm:grid-cols-2">
        <legend className="px-1 text-[13px] font-medium">Family (optional)</legend>
        <FormField id="family-father" label="Father's name" error={fieldError('family.fatherName')}>
          <Input {...fieldA11y('family-father', fieldError('family.fatherName'))} {...register('family.fatherName')} />
        </FormField>
        <FormField id="family-mother" label="Mother's name" error={fieldError('family.motherName')}>
          <Input {...fieldA11y('family-mother', fieldError('family.motherName'))} {...register('family.motherName')} />
        </FormField>
        <FormField id="family-spouse" label="Spouse's name" error={fieldError('family.spouseName')}>
          <Input {...fieldA11y('family-spouse', fieldError('family.spouseName'))} {...register('family.spouseName')} />
        </FormField>
        <FormField id="family-children" label="Number of children" error={fieldError('family.numberOfChildren')}>
          <Input inputMode="numeric" {...fieldA11y('family-children', fieldError('family.numberOfChildren'))} {...register('family.numberOfChildren')} />
        </FormField>
      </fieldset>
      <div className="flex items-center gap-2">
        <Button type="submit" disabled={isLoading || !isDirty}>
          {isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
          {isLoading ? 'Saving…' : 'Save changes'}
        </Button>
        {isDirty ? (
          <Button variant="ghost" onClick={() => reset()} disabled={isLoading}>
            Discard
          </Button>
        ) : null}
      </div>
    </form>
  )
}
