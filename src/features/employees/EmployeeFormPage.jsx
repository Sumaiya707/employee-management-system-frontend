// Create (POST /api/employees) or edit (PATCH /api/employees/:id) an employee.
// This is the ONE place where every workforce member (Employee, HR or Department Head) is created:
// one Save creates the employee record AND its linked login account. The account
// uses the employee email, gets the chosen login role and must change the
// temporary password at first login.
// Only the Super Admin sees the "Login role" choice. For HR it is hidden and the
// person always gets the Employee role (the backend checks the same rules).
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeftIcon, Loader2Icon } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { z } from 'zod'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { FormField, FormSection } from '@/components/FormField'
import { PageHeader } from '@/components/PageHeader'
import { PasswordInput } from '@/components/PasswordInput'
import { ErrorState, LoadingBlock } from '@/components/QueryState'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Input, NativeSelect, Textarea } from '@/components/ui/input'
import { useGetDepartmentQuery, useListDepartmentsQuery } from '@/features/departments/departmentsApi'
import { useSession } from '@/features/auth/useSession'
import { useListDesignationsQuery } from '@/features/designations/designationsApi'
import { applyFieldErrors, normalizeError } from '@/lib/apiError'
import { EMPLOYMENT_TYPE_LABELS, GENDER_LABELS, RELIGION_LABELS, STATUS_CHOICE_LABELS, fullName, toDateInput } from '@/lib/format'
import { errorAt, fieldA11y } from '@/lib/form'
import { canBeDepartmentHead } from '@/lib/permissions'
import {
  PASSWORD_HINT,
  addressField,
  emailField,
  emergencyContactField,
  familyField,
  familyForApi,
  familyForForm,
  nameField,
  optionalPastDate,
  requiredDate,
  requiredPhone,
  strongPassword,
} from '@/lib/validation'
import { useCreateEmployeeMutation, useGetEmployeeQuery, useUpdateEmployeeMutation } from './employeesApi'

// The value of the "Company level" choice in the department dropdown. It is for a
// company-level position such as Chief Executive Officer, which belongs to no
// department; it is sent to the backend as department null.
const COMPANY_LEVEL = 'company'

// The login roles a person can have (backend: config/roles.js LOGIN_ROLE_KEYS).
// Only the Super Admin sees this choice; HR always creates Employee accounts.
// Which department a Department Head leads is set on the Departments page.
const LOGIN_ROLE_LABELS = { employee: 'Employee', hr: 'HR', department_head: 'Department Head' }

// Department Head is offered only for Full-time employees (lib/permissions.js).
// It stays in the list while it is the chosen role, so the dropdown never shows
// a different role than the one that would be saved; saving then explains the rule.
function loginRoleLabels(employmentType, chosenRole) {
  if (canBeDepartmentHead(employmentType) || chosenRole === 'department_head') {
    return LOGIN_ROLE_LABELS
  }
  return { employee: LOGIN_ROLE_LABELS.employee, hr: LOGIN_ROLE_LABELS.hr }
}

// The same messages as the backend (services/employee.service.js).
const HEAD_ROLE_NOT_ALLOWED = 'Only Full-time employees can have the Department Head login role. Set the employment type to Full-time, or choose another login role.'
const HEAD_ROLE_KEEPS_TYPE =
  'This person has the Department Head login role, which is only for Full-time employees. The Super Admin must change the login role first; then the employment type can be changed.'
const ROLE_HINT = 'HR and Department Heads also keep their own attendance, leave and roster. Department Head is only for Full-time employees.'

function choice(labels, message) {
  return z.string().refine((value) => Object.keys(labels).includes(value), message)
}

// Edit form rules (same rules as the backend's employee.validators.js).
const editSchema = z.object({
  firstName: nameField('First name'),
  lastName: nameField('Last name'),
  email: emailField,
  gender: choice(GENDER_LABELS, 'Select a gender'),
  // Religion on EDIT: may stay '' for an older record that has none yet, so other
  // changes can still be saved. (A new employee must choose one: see createSchema.)
  religion: z.string(),
  phone: requiredPhone,
  // Department is required and is chosen first: the designation list below only
  // shows the designations of the chosen department ('company' = Company level).
  department: z.string().min(1, 'Select a department or Company level'),
  // Designation is required: it is the employee's position. '' (nothing chosen)
  // shows the message below and the form is not sent.
  designation: z.string().min(1, 'Select a designation'),
  employmentType: choice(EMPLOYMENT_TYPE_LABELS, 'Select an employment type'),
  // Only Active, Resigned or Terminated ("On leave" is shown automatically).
  employmentStatus: choice(STATUS_CHOICE_LABELS, 'Select a job status'),
  joiningDate: requiredDate('Joining date'),
  // Only used for Resigned or Terminated ('' = not set); see onSubmit.
  lastWorkingDay: z.string(),
  address: addressField,
  permanentAddress: addressField,
  dateOfBirth: optionalPastDate,
  emergencyContact: emergencyContactField,
  family: familyField,
  // The login role ("employee", "hr" or "department_head"); the backend checks who may choose it.
  role: z.string(),
})

// Create form rules: all edit rules, plus the temporary password, which exists
// only when creating. There is no Employee ID field: the backend assigns the next
// number automatically when the employee is saved. Login access is not a separate
// field: it follows the job status.
const createSchema = editSchema.extend({
  password: strongPassword,
  // A new employee must have a religion (used for religion-specific holidays).
  religion: choice(RELIGION_LABELS, 'Select a religion'),
})

const EMPTY = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  gender: '',
  religion: '',
  phone: '',
  department: '',
  designation: '',
  employmentType: '',
  employmentStatus: 'active',
  joiningDate: '',
  lastWorkingDay: '',
  address: '',
  permanentAddress: '',
  dateOfBirth: '',
  emergencyContact: { name: '', phone: '', relationship: '' },
  family: { fatherName: '', motherName: '', spouseName: '', numberOfChildren: '' },
  role: 'employee',
}

// The stored job status as a dropdown value. An old stored "on_leave" (from
// before "On leave" became automatic) is shown as "active", the only matching choice.
function statusChoiceFrom(employmentStatus) {
  if (employmentStatus === 'resigned' || employmentStatus === 'terminated') {
    return employmentStatus
  }
  return 'active'
}

function valuesFrom(employee) {
  const contact = employee.emergencyContact || {}
  // The department dropdown value: the department id, or 'company' for an employee
  // with a company-level designation (they have no department).
  let departmentId = ''
  if (employee.department) {
    departmentId = employee.department.id
  } else if (employee.designation && employee.designation.isCompanyLevel) {
    departmentId = COMPANY_LEVEL
  }
  let designationId = ''
  if (employee.designation) {
    designationId = employee.designation.id
  }
  // The login role of the linked account ("employee" if it cannot be read).
  let role = 'employee'
  if (employee.account && employee.account.role) {
    role = employee.account.role.key
  }
  return {
    firstName: employee.firstName,
    lastName: employee.lastName,
    email: employee.email,
    gender: employee.gender || '',
    // '' = not filled in yet (records created before the field existed).
    religion: employee.religion || '',
    phone: employee.phone || '',
    department: departmentId,
    designation: designationId,
    employmentType: employee.employmentType || '',
    employmentStatus: statusChoiceFrom(employee.employmentStatus),
    joiningDate: toDateInput(employee.joiningDate),
    lastWorkingDay: employee.lastWorkingDay || '',
    address: employee.address || '',
    permanentAddress: employee.permanentAddress || '',
    dateOfBirth: toDateInput(employee.dateOfBirth),
    emergencyContact: { name: contact.name || '', phone: contact.phone || '', relationship: contact.relationship || '' },
    family: familyForForm(employee.family),
    role: role,
  }
}

const FORM_FIELDS = Object.keys(EMPTY)

// The hint under the religion dropdown.
const RELIGION_HINT = 'Used only for religion-specific holidays. Shown only on this employee\'s details.'

// The hint under the Employee ID box of the new-employee form.
const AUTOMATIC_ID_HINT = 'Employee ID will be assigned automatically when you save.'

// The hint under the last working day field.
const LAST_DAY_HINT = 'The last day this person worked.'
// The hint under the job status dropdown.
const STATUS_HINT = 'Resigned or Terminated blocks login. On leave is shown automatically from approved leave.'

function OptionList({ labels, placeholder }) {
  return (
    <>
      {placeholder ? <option value="">{placeholder}</option> : null}
      {Object.entries(labels).map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </>
  )
}

// The choices of the department or designation dropdown:
//   listQuery  the result of useListDepartmentsQuery / useListDesignationsQuery (active ones only)
//   current    the employee's current department or designation (null when creating)
// The current one is always kept in the list, even if it became inactive,
// so the edit form still shows what the employee has now.
function assignmentOptions(listQuery, current) {
  const options = []
  let currentIsListed = false
  if (listQuery.data) {
    for (const item of listQuery.data.items) {
      options.push({ id: item.id, name: item.name })
      if (current && item.id === current.id) {
        currentIsListed = true
      }
    }
  }
  if (current && !currentIsListed) {
    let name = current.name
    if (!current.isActive) {
      name = name + ' (inactive)'
    }
    options.push({ id: current.id, name: name })
  }
  return options
}

// The first, empty choice of a department or designation dropdown.
function emptyChoiceText(listQuery, loadingText, noneText) {
  if (listQuery.isLoading) {
    return loadingText
  }
  return noneText
}

// The hint under a department or designation dropdown, if something needs explaining.
function assignmentHint(listQuery, options, failedText, emptyText) {
  if (listQuery.isError) {
    return failedText
  }
  if (listQuery.data && options.length === 0) {
    return emptyText
  }
  return undefined
}

function EmployeeForm({ employee }) {
  const isEdit = Boolean(employee)
  const navigate = useNavigate()
  // Only the Super Admin may choose the login role (Employee, HR or Department Head).
  const { isSuperAdmin } = useSession()
  // Only active departments can be newly assigned.
  const departments = useListDepartmentsQuery({ status: 'active', limit: 100, sort: 'name' })
  const [createEmployee] = useCreateEmployeeMutation()
  const [updateEmployee] = useUpdateEmployeeMutation()
  const [formError, setFormError] = useState(null)

  // Everything that differs between creating and editing.
  let schema = createSchema
  let startValues = EMPTY
  let identityText = 'The Employee ID is assigned automatically when you save. It is permanent and never reused.'
  let emailHint = 'Also the login email'
  let cancelLink = '/employees'
  let submitText = 'Create employee'
  if (isEdit) {
    schema = editSchema
    startValues = valuesFrom(employee)
    identityText = 'The Employee ID never changes.'
    emailHint = 'Also changes the login email'
    cancelLink = '/employees/' + employee.id
    submitText = 'Save changes'
  }

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors, dirtyFields, isSubmitting, isDirty },
  } = useForm({ resolver: zodResolver(schema), defaultValues: startValues, mode: 'onTouched' })

  // The department chosen right now (useWatch redraws the form when it changes).
  // Only ITS active designations are loaded; nothing is loaded until a department
  // is chosen (skip).
  const selectedDepartment = useWatch({ control, name: 'department' })
  // The last working day is asked only for someone who left.
  const selectedStatus = useWatch({ control, name: 'employmentStatus' })
  const hasLeft = selectedStatus === 'resigned' || selectedStatus === 'terminated'

  // Editing a Department Head: the backend removes them as head when their
  // department changes, they leave, or their login role changes. We warn first.
  const selectedRole = useWatch({ control, name: 'role' })
  // Department Head is only offered for Full-time employees (see loginRoleLabels).
  const selectedType = useWatch({ control, name: 'employmentType' })
  let employeeDepartmentId = null
  if (isEdit && employee.department) {
    employeeDepartmentId = employee.department.id
  }
  const ownDepartment = useGetDepartmentQuery(employeeDepartmentId, { skip: employeeDepartmentId === null })
  const isHead = Boolean(ownDepartment.data && ownDepartment.data.head && ownDepartment.data.head.id === employee.id)
  const losesHeadship = isHead && (selectedDepartment !== startValues.department || hasLeft || selectedRole !== 'department_head')
  // The values waiting for the "Remove as Department Head?" confirmation, or null.
  const [valuesToConfirm, setValuesToConfirm] = useState(null)

  const designations = useListDesignationsQuery(
    { status: 'active', departmentId: selectedDepartment, limit: 100, sort: 'name' },
    { skip: !selectedDepartment },
  )

  // The error message of each field (undefined while the field is valid).
  const errorText = {
    firstName: errorAt(errors, 'firstName'),
    lastName: errorAt(errors, 'lastName'),
    gender: errorAt(errors, 'gender'),
    religion: errorAt(errors, 'religion'),
    dateOfBirth: errorAt(errors, 'dateOfBirth'),
    department: errorAt(errors, 'department'),
    designation: errorAt(errors, 'designation'),
    joiningDate: errorAt(errors, 'joiningDate'),
    lastWorkingDay: errorAt(errors, 'lastWorkingDay'),
    employmentType: errorAt(errors, 'employmentType'),
    employmentStatus: errorAt(errors, 'employmentStatus'),
    email: errorAt(errors, 'email'),
    phone: errorAt(errors, 'phone'),
    address: errorAt(errors, 'address'),
    permanentAddress: errorAt(errors, 'permanentAddress'),
    fatherName: errorAt(errors, 'family.fatherName'),
    motherName: errorAt(errors, 'family.motherName'),
    spouseName: errorAt(errors, 'family.spouseName'),
    numberOfChildren: errorAt(errors, 'family.numberOfChildren'),
    contactName: errorAt(errors, 'emergencyContact.name'),
    contactRelationship: errorAt(errors, 'emergencyContact.relationship'),
    contactPhone: errorAt(errors, 'emergencyContact.phone'),
    password: errorAt(errors, 'password'),
    role: errorAt(errors, 'role'),
  }

  // The empty first choice of the Religion dropdown:
  //   new employee                 "Select…"      (a religion must be chosen)
  //   older record without one     "Not set yet"  (may stay empty: other changes still save)
  //   religion already filled in   none           (it can be changed, but not cleared)
  let religionPlaceholder = 'Select…'
  if (isEdit && employee.religion) {
    religionPlaceholder = null
  } else if (isEdit) {
    religionPlaceholder = 'Not set yet'
  }

  let currentDepartment = null
  let currentDesignation = null
  if (isEdit) {
    currentDepartment = employee.department
    currentDesignation = employee.designation
  }
  // The employee's current designation is only offered while their current
  // department (or Company level) is still selected: it belongs there.
  let keptDesignation = null
  if (isEdit && selectedDepartment !== '' && selectedDepartment === startValues.department) {
    keptDesignation = currentDesignation
  }
  const departmentOptions = assignmentOptions(departments, currentDepartment)
  const designationOptions = assignmentOptions(designations, keptDesignation)
  const departmentHint = assignmentHint(departments, departmentOptions, 'Departments could not be loaded.', 'No active departments yet.')
  const designationHint = assignmentHint(designations, designationOptions, 'Designations could not be loaded.', 'No active designations here yet.')

  // The first, empty choice of the designation dropdown.
  let designationEmptyText = 'Select a department first'
  if (selectedDepartment) {
    designationEmptyText = emptyChoiceText(designations, 'Loading designations…', 'Select a designation…')
  }

  // A designation belongs to one department (or to Company level), so a new choice
  // clears the designation: the person must pick one that belongs to it.
  function clearDesignation() {
    setValue('designation', '', { shouldDirty: true })
  }

  // The Save button.
  async function onSubmit(values) {
    setFormError(null)
    // Someone who leaves now needs a last working day.
    if (hasLeft && values.lastWorkingDay === '' && (!isEdit || dirtyFields.employmentStatus)) {
      setError('lastWorkingDay', { message: 'Enter the last working day' })
      return
    }
    // Only Full-time employees may be Department Heads (the backend checks this too).
    // Checked only when the type or the role changes, like the backend.
    const typeChanged = !isEdit || Boolean(dirtyFields.employmentType)
    const roleChanged = !isEdit || Boolean(dirtyFields.role)
    if (!canBeDepartmentHead(values.employmentType) && (typeChanged || roleChanged)) {
      if (isHead && typeChanged) {
        setError('employmentType', {
          message:
            'This person is the head of ' + ownDepartment.data.name +
            '. Only Full-time employees can be department heads, so remove them as head on the Departments page (and change their login role) before changing the employment type.',
        })
        return
      }
      if (values.role === 'department_head') {
        if (roleChanged) {
          setError('role', { message: HEAD_ROLE_NOT_ALLOWED })
        } else {
          setError('employmentType', { message: HEAD_ROLE_KEEPS_TYPE })
        }
        return
      }
    }
    // Ask first when saving would remove a Department Head.
    if (losesHeadship) {
      setValuesToConfirm(values)
      return
    }
    await save(values)
  }

  async function confirmSave() {
    const values = valuesToConfirm
    setValuesToConfirm(null)
    await handleSubmit(() => save(values))()
  }

  async function save(values) {
    try {
      if (isEdit) {
        // PATCH accepts only changed fields; an empty date of birth clears it.
        const changes = {}
        for (const key of Object.keys(dirtyFields)) {
          changes[key] = values[key]
        }
        if ('dateOfBirth' in changes && changes.dateOfBirth === '') changes.dateOfBirth = null
        // Active people have no last working day (the backend clears an old one).
        if (!hasLeft) delete changes.lastWorkingDay
        if ('lastWorkingDay' in changes && changes.lastWorkingDay === '') changes.lastWorkingDay = null
        // "Company level" is sent as no department (null).
        if ('department' in changes && changes.department === COMPANY_LEVEL) changes.department = null
        // The whole family block is sent when any part of it changed.
        if ('family' in changes) changes.family = familyForApi(values.family)
        if (Object.keys(changes).length === 0) {
          navigate('/employees/' + employee.id)
          return
        }
        await updateEmployee({ id: employee.id, changes: changes }).unwrap()
        toast.success('Employee updated')
        navigate('/employees/' + employee.id)
      } else {
        const body = { ...values }
        if (body.dateOfBirth === '') delete body.dateOfBirth
        if (!hasLeft || body.lastWorkingDay === '') delete body.lastWorkingDay
        // "Company level" is sent as no department (null).
        if (body.department === COMPANY_LEVEL) body.department = null
        body.family = familyForApi(body.family)
        const created = await createEmployee(body).unwrap()
        // The Employee ID comes from the backend's answer (it chose the number).
        toast.success('Employee #' + created.employeeCode + ' created', { description: 'Login account ' + created.email + ' must change the temporary password at first login.' })
        navigate('/employees/' + created.id)
      }
    } catch (error) {
      const problem = normalizeError(error)
      const shown = applyFieldErrors(problem.fieldErrors, setError, FORM_FIELDS)
      setFormError(shown ? 'Please correct the highlighted fields.' : problem.message)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  // The warning for a Department Head.
  let headWarning = ''
  if (losesHeadship) {
    headWarning = 'Saving will remove ' + fullName(employee) + ' as head of ' + ownDepartment.data.name + '. The department will have no head until a new one is assigned.'
  } else if (isHead) {
    headWarning = fullName(employee) + ' leads the ' + ownDepartment.data.name + ' department. Changing the department, the login role, or the job status to Resigned or Terminated removes them as head. Their employment type must stay Full-time while they are head.'
  }

  // The text at the left of the Save button.
  const hasErrors = Object.keys(errors).length > 0
  let footerText = 'Fields marked * are required.'
  if (hasErrors) {
    footerText = 'Please correct the highlighted fields.'
  } else if (isEdit && isDirty) {
    footerText = 'You have unsaved changes.'
  } else if (isEdit) {
    footerText = 'No changes yet.'
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <Card>
        <CardContent className="flex flex-col gap-8 p-5 sm:p-6">
          {formError ? <Alert variant="danger">{formError}</Alert> : null}

          <FormSection title="Personal details" description={identityText}>
            {/* The Employee ID is never typed in: editing shows the existing one,
                creating shows that the backend assigns it on save. */}
            {isEdit ? (
              <FormField id="employeeCode" label="Employee ID">
                <Input id="employeeCode" value={'#' + employee.employeeCode} disabled readOnly />
              </FormField>
            ) : (
              <FormField id="employeeCode" label="Employee ID" hint={AUTOMATIC_ID_HINT}>
                <Input {...fieldA11y('employeeCode', undefined, AUTOMATIC_ID_HINT)} value="Assigned automatically" disabled readOnly />
              </FormField>
            )}
            <FormField id="dateOfBirth" label="Date of birth" error={errorText.dateOfBirth}>
              <Input type="date" {...fieldA11y('dateOfBirth', errorText.dateOfBirth)} {...register('dateOfBirth')} />
            </FormField>
            <FormField id="firstName" label="First name" error={errorText.firstName} required>
              <Input autoComplete="off" {...fieldA11y('firstName', errorText.firstName)} {...register('firstName')} />
            </FormField>
            <FormField id="lastName" label="Last name" error={errorText.lastName} required>
              <Input autoComplete="off" {...fieldA11y('lastName', errorText.lastName)} {...register('lastName')} />
            </FormField>
            <FormField id="gender" label="Gender" error={errorText.gender} required>
              <NativeSelect {...fieldA11y('gender', errorText.gender)} {...register('gender')}>
                <OptionList labels={GENDER_LABELS} placeholder="Select…" />
              </NativeSelect>
            </FormField>
            <FormField id="religion" label="Religion" error={errorText.religion} hint={RELIGION_HINT} required={religionPlaceholder !== 'Not set yet'}>
              <NativeSelect {...fieldA11y('religion', errorText.religion, RELIGION_HINT)} {...register('religion')}>
                <OptionList labels={RELIGION_LABELS} placeholder={religionPlaceholder} />
              </NativeSelect>
            </FormField>
          </FormSection>

          {isHead ? <Alert variant={losesHeadship ? 'warning' : 'info'}>{headWarning}</Alert> : null}

          <FormSection title="Job" description="The department decides which designations can be chosen.">
            <FormField id="department" label="Department" error={errorText.department} hint={departmentHint} required>
              <NativeSelect {...fieldA11y('department', errorText.department, departmentHint)} {...register('department', { onChange: clearDesignation })}>
                <option value="">{emptyChoiceText(departments, 'Loading departments…', 'Select a department…')}</option>
                <option value={COMPANY_LEVEL}>Company level (no department)</option>
                {departmentOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            <FormField id="designation" label="Designation" error={errorText.designation} hint={designationHint} required>
              <NativeSelect {...fieldA11y('designation', errorText.designation, designationHint)} {...register('designation')}>
                <option value="">{designationEmptyText}</option>
                {designationOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            <FormField id="joiningDate" label="Joining date" error={errorText.joiningDate} required>
              <Input type="date" {...fieldA11y('joiningDate', errorText.joiningDate)} {...register('joiningDate')} />
            </FormField>
            <FormField id="employmentType" label="Employment type" error={errorText.employmentType} required>
              <NativeSelect {...fieldA11y('employmentType', errorText.employmentType)} {...register('employmentType')}>
                <OptionList labels={EMPLOYMENT_TYPE_LABELS} placeholder="Select…" />
              </NativeSelect>
            </FormField>
            {/* The job status decides login access: Resigned or Terminated blocks it. */}
            <FormField id="employmentStatus" label="Job status" error={errorText.employmentStatus} hint={STATUS_HINT} required>
              <NativeSelect {...fieldA11y('employmentStatus', errorText.employmentStatus, STATUS_HINT)} {...register('employmentStatus')}>
                <OptionList labels={STATUS_CHOICE_LABELS} />
              </NativeSelect>
            </FormField>
            {hasLeft ? (
              <FormField id="lastWorkingDay" label="Last working day" error={errorText.lastWorkingDay} hint={LAST_DAY_HINT} required>
                <Input type="date" {...fieldA11y('lastWorkingDay', errorText.lastWorkingDay, LAST_DAY_HINT)} {...register('lastWorkingDay')} />
              </FormField>
            ) : null}
          </FormSection>

          <FormSection title="Contact">
            <FormField id="email" label="Email" error={errorText.email} hint={emailHint} required>
              <Input type="email" autoComplete="off" {...fieldA11y('email', errorText.email, emailHint)} {...register('email')} />
            </FormField>
            <FormField id="phone" label="Phone" error={errorText.phone} required>
              <Input type="tel" {...fieldA11y('phone', errorText.phone)} {...register('phone')} />
            </FormField>
            <FormField id="address" label="Present address" error={errorText.address}>
              <Textarea rows={2} {...fieldA11y('address', errorText.address)} {...register('address')} />
            </FormField>
            <FormField id="permanentAddress" label="Permanent address" error={errorText.permanentAddress}>
              <Textarea rows={2} {...fieldA11y('permanentAddress', errorText.permanentAddress)} {...register('permanentAddress')} />
            </FormField>
          </FormSection>

          <FormSection title="Emergency contact" description="Optional. The person to call in an emergency.">
            <FormField id="ec-name" label="Name" error={errorText.contactName}>
              <Input {...fieldA11y('ec-name', errorText.contactName)} {...register('emergencyContact.name')} />
            </FormField>
            <FormField id="ec-relationship" label="Relationship" error={errorText.contactRelationship}>
              <Input {...fieldA11y('ec-relationship', errorText.contactRelationship)} {...register('emergencyContact.relationship')} />
            </FormField>
            <FormField id="ec-phone" label="Phone" error={errorText.contactPhone}>
              <Input type="tel" {...fieldA11y('ec-phone', errorText.contactPhone)} {...register('emergencyContact.phone')} />
            </FormField>
          </FormSection>

          <FormSection title="Family" description="Optional. The employee can also fill this in on My Personnel Information.">
            <FormField id="family-father" label="Father's name" error={errorText.fatherName}>
              <Input {...fieldA11y('family-father', errorText.fatherName)} {...register('family.fatherName')} />
            </FormField>
            <FormField id="family-mother" label="Mother's name" error={errorText.motherName}>
              <Input {...fieldA11y('family-mother', errorText.motherName)} {...register('family.motherName')} />
            </FormField>
            <FormField id="family-spouse" label="Spouse's name" error={errorText.spouseName}>
              <Input {...fieldA11y('family-spouse', errorText.spouseName)} {...register('family.spouseName')} />
            </FormField>
            <FormField id="family-children" label="Number of children" error={errorText.numberOfChildren}>
              <Input inputMode="numeric" {...fieldA11y('family-children', errorText.numberOfChildren)} {...register('family.numberOfChildren')} />
            </FormField>
          </FormSection>

          {/* Login account: the role (Super Admin only) and, when creating, the temporary password.
              When editing, HR sees nothing here: the role cannot be changed by HR. */}
          {!isEdit || isSuperAdmin ? (
            <FormSection title="Login account" description="The person logs in with the email above. A temporary password must be replaced at first login.">
              {isSuperAdmin ? (
                <FormField id="role" label="Login role" error={errorText.role} hint={ROLE_HINT} required>
                  <NativeSelect {...fieldA11y('role', errorText.role, true)} {...register('role')}>
                    <OptionList labels={loginRoleLabels(selectedType, selectedRole)} />
                  </NativeSelect>
                </FormField>
              ) : null}
              {!isEdit ? (
                <FormField id="password" label="Temporary password" error={errorText.password} hint={PASSWORD_HINT} required>
                  <PasswordInput autoComplete="new-password" {...fieldA11y('password', errorText.password, PASSWORD_HINT)} {...register('password')} />
                </FormField>
              ) : null}
            </FormSection>
          ) : null}
        </CardContent>
        {/* The footer stays visible while the long form scrolls. */}
        <CardFooter className="sticky bottom-0 z-10 flex-wrap justify-between rounded-b-lg bg-card">
          <p className={hasErrors ? 'text-sm text-danger' : 'text-sm text-muted-foreground'} aria-live="polite">
            {footerText}
          </p>
          <div className="flex items-center gap-2">
            <Button asChild variant="outline">
              <Link to={cancelLink}>Cancel</Link>
            </Button>
            <Button type="submit" disabled={isSubmitting || (isEdit && !isDirty)}>
              {isSubmitting ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
              {submitText}
            </Button>
          </div>
        </CardFooter>
      </Card>
      <ConfirmDialog
        open={valuesToConfirm !== null}
        onOpenChange={() => setValuesToConfirm(null)}
        title="Remove as Department Head?"
        description={headWarning}
        confirmText="Save and remove as head"
        destructive
        onConfirm={confirmSave}
      />
    </form>
  )
}

export default function EmployeeFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const employeeQuery = useGetEmployeeQuery(id, { skip: !isEdit })

  // The back link differs between creating and editing.
  let backTo = '/employees'
  let backText = 'Employees'
  if (isEdit) {
    backTo = '/employees/' + id
    backText = 'Back to employee'
  }
  const back = (
    <Link to={backTo} className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground">
      <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
      {backText}
    </Link>
  )

  // Editing: while the employee loads, or if loading failed, show the page
  // title and back link with the loading placeholder or the error message.
  if (isEdit && (employeeQuery.isLoading || employeeQuery.isError)) {
    let stateContent
    if (employeeQuery.isLoading) {
      stateContent = <LoadingBlock />
    } else {
      stateContent = <ErrorState error={employeeQuery.error} onRetry={employeeQuery.refetch} />
    }
    return (
      <>
        <PageHeader title="Edit employee">{back}</PageHeader>
        {stateContent}
      </>
    )
  }

  // Creating: an empty form. Editing: the form filled with the loaded employee.
  if (!isEdit) {
    return (
      <>
        <PageHeader title="New employee" description="Creates the employee record and its login account together.">
          {back}
        </PageHeader>
        <EmployeeForm key="new" employee={null} />
      </>
    )
  }

  const employee = employeeQuery.data
  return (
    <>
      <PageHeader title={'Edit ' + fullName(employee)} description="Changes to name and email are copied to the login account.">
        {back}
      </PageHeader>
      <EmployeeForm key={employee.id} employee={employee} />
    </>
  )
}
