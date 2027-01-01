// Main purpose: Employee যেন নিজের contact, emergency contact এবং family information নিজে edit ও save করতে পারে।

// ********** IMPORTS: Form তৈরি, validation, API update এবং UI দেখানোর জন্য প্রয়োজনীয় tools **********
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2Icon } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { FormField, FormSection } from '@/components/FormField'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { applyFieldErrors, normalizeError } from '@/lib/apiError'
import { errorAt, fieldA11y } from '@/lib/form'
import { addressField, emergencyContactField, familyField, familyForApi, familyForForm, requiredPhone } from '@/lib/validation'
import { useUpdateProfileMutation } from './profileApi'

// ********** FORM VALIDATION: Employee-এর দেওয়া information ঠিক আছে কি না check করে **********
// Backend-এর updateProfileSchema-এর একই fields এবং validation rules ব্যবহার করা হয়েছে।
// Phone required, কিন্তু বাকি information optional — Employee চাইলে পরে পূরণ বা পরিবর্তন করতে পারে।
const contactSchema = z.object({
  phone: requiredPhone,
  address: addressField,
  permanentAddress: addressField,
  emergencyContact: emergencyContactField,
  family: familyField,
})

// ********** DEFAULT VALUES: Database থেকে পাওয়া Employee information দিয়ে form পূরণ করে **********
// Employee-এর আগে থেকে save করা information থাকলে সেটি form-এ দেখায়।
// কোনো information না থাকলে empty string ব্যবহার করে।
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

// PATCH /api/profile: Employee শুধু নিজের phone, address, emergency contact এবং family information update করতে পারে।
// Job-related information Employee নিজে change করতে পারে না; এগুলো HR manage করে।
export function ContactForm({ employee }) {
  // API request পাঠানোর function এবং request চলাকালীন loading status নেয়।
  const [updateProfile, { isLoading }] = useUpdateProfileMutation()

  // API থেকে general error এলে সেটি form-এর উপরে দেখানোর জন্য state।
  const [formError, setFormError] = useState(null)

  // ********** REACT HOOK FORM: Form-এর values, validation এবং change track করে **********
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, dirtyFields, isDirty },
  } = useForm({ resolver: zodResolver(contactSchema), defaultValues: contactDefaults(employee) })

  // ********** FORM SUBMISSION: Employee-এর পরিবর্তিত information backend-এ পাঠায় ******************
  async function onSubmit(values) {
    // আগের general error থাকলে clear করে।
    setFormError(null)

    // শুধু Employee যেসব field change করেছে, সেগুলো রাখার জন্য empty object।
    const changes = {}

    // dirtyFields check করে — কোন field পরিবর্তন হয়েছে তা শনাক্ত করে।
    // Unchanged information API-তে পাঠানো হয় না।
    if (dirtyFields.phone) changes.phone = values.phone
    if (dirtyFields.address) changes.address = values.address
    if (dirtyFields.permanentAddress) changes.permanentAddress = values.permanentAddress
    if (dirtyFields.emergencyContact) changes.emergencyContact = values.emergencyContact
    if (dirtyFields.family) changes.family = familyForApi(values.family)

    try {
      // ********** API REQUEST: পরিবর্তিত information backend-এ update করার জন্য পাঠায় *****************
      // unwrap() successful response-এর data দেয় এবং API error হলে catch block-এ পাঠায়।
      const result = await updateProfile(changes).unwrap()

      // Save successful হলে নতুন database information দিয়ে form reset করে।
      // ফলে form আর unsaved changes হিসেবে দেখায় না।
      reset(contactDefaults(result.data.employee))

      // User-কে successful update-এর notification দেখায়।
      toast.success('Personal information saved')
    } catch (error) {
      // ********** ERROR HANDLING: Backend থেকে আসা error বুঝে form-এ দেখায় **********************
      // API error-কে standard format-এ convert করে।
      const problem = normalizeError(error)

      // কোনো নির্দিষ্ট field-এ validation error থাকলে সেই field-এর নিচে দেখায়।
      const shown = applyFieldErrors(problem.fieldErrors, setError, ['phone', 'address', 'permanentAddress', 'emergencyContact', 'family'])

      // Field-specific error না থাকলে general error message দেখায়।
      if (!shown) setFormError(problem.message)
    }
  }

  // ********** FIELD ERROR: নির্দিষ্ট input field-এর validation error বের করে **********
  const fieldError = (path) => errorAt(errors, path)

  // ********** FORM UI: Contact, Emergency contact এবং Family information-এর fields দেখায় **********
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">

      {/* General API error থাকলে form-এর উপরে দেখায়। */}
      {formError ? <Alert variant="danger">{formError}</Alert> : null}

      {/* ********** CONTACT SECTION: Employee-এর নিজের phone ও address information ********** */}
      <FormSection title="Contact" className="lg:grid-cols-1">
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
      </FormSection>

      {/* ********** EMERGENCY CONTACT SECTION: জরুরি প্রয়োজনে যোগাযোগ করার ব্যক্তির information ********** */}
      <FormSection title="Emergency contact" className="lg:grid-cols-1">
        <FormField id="ec-name" label="Name" error={fieldError('emergencyContact.name')}>
          <Input {...fieldA11y('ec-name', fieldError('emergencyContact.name'))} {...register('emergencyContact.name')} />
        </FormField>
        <FormField id="ec-phone" label="Phone" error={fieldError('emergencyContact.phone')}>
          <Input type="tel" {...fieldA11y('ec-phone', fieldError('emergencyContact.phone'))} {...register('emergencyContact.phone')} />
        </FormField>
        <FormField id="ec-relationship" label="Relationship" error={fieldError('emergencyContact.relationship')}>
          <Input {...fieldA11y('ec-relationship', fieldError('emergencyContact.relationship'))} {...register('emergencyContact.relationship')} />
        </FormField>
      </FormSection>

      {/* ********** FAMILY SECTION: Employee-এর optional family information ********** */}
      <FormSection title="Family (optional)" className="lg:grid-cols-1">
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
      </FormSection>

      {/* ********** FORM FOOTER: Unsaved changes, Discard এবং Save button handle করে ******************* */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {/* কোনো field change না হলে No changes yet, আর change হলে unsaved message দেখায়। */}
          {isDirty ? 'You have unsaved changes.' : 'No changes yet.'}
        </p>
        <div className="flex items-center gap-2">
          {/* Discard চাপলে Employee-এর করা unsaved changes বাতিল হয়************************। */}
          {isDirty ? (
            <Button variant="ghost" onClick={() => reset()} disabled={isLoading}>
              Discard
            </Button>
          ) : null}

          {/* Change থাকলে Save করা যায়; API request চলাকালীন button disabled থাকে********************। */}
          <Button type="submit" disabled={isLoading || !isDirty}>
            {isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
            {isLoading ? 'Saving…' : 'Save changes'}
          </Button>
        </div>
      </div>
    </form>
  )
}