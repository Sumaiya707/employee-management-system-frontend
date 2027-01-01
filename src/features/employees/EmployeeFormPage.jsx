
// Main purpose: Employee create এবং edit form manage করে।
// New Employee তৈরি, existing employee update, form validation এবং backend API submission handle করে।

// ********** IMPORTS: Form validation, React hooks, routing, UI components এবং API functions **********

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

import {
  EMPLOYMENT_TYPE_LABELS,
  GENDER_LABELS,
  RELIGION_LABELS,
  STATUS_CHOICE_LABELS,
  fullName,
  toDateInput,
} from '@/lib/format'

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

import {
  useCreateEmployeeMutation,
  useGetEmployeeQuery,
  useUpdateEmployeeMutation,
} from './employeesApi'


// ********** COMPANY LEVEL: Department ছাড়া company-level position বোঝানোর জন্য special value **********

const COMPANY_LEVEL = 'company'


// ********** LOGIN ROLE LABELS: Employee-এর login account-এর possible roles **********
// Super Admin role select করতে পারে। HR নতুন account তৈরি করলে Employee role পায়।

const LOGIN_ROLE_LABELS = {
  employee: 'Employee',
  hr: 'HR',
  department_head: 'Department Head',
}


// ********** LOGIN ROLE OPTIONS: Employment type অনুযায়ী available login role দেখায় **********
// Department Head role শুধু Full-time employee-এর জন্য available।
// আগে থেকে Department Head role থাকলে selected role list-এ রাখা হয়।

function loginRoleLabels(employmentType, chosenRole) {
  if (canBeDepartmentHead(employmentType) || chosenRole === 'department_head') {
    return LOGIN_ROLE_LABELS
  }

  return {
    employee: LOGIN_ROLE_LABELS.employee,
    hr: LOGIN_ROLE_LABELS.hr,
  }
}


// ********** BUSINESS RULE MESSAGES: Department Head role-এর restrictions বোঝানোর messages **********

const HEAD_ROLE_NOT_ALLOWED =
  'Only Full-time employees can have the Department Head login role. Set the employment type to Full-time, or choose another login role.'

const HEAD_ROLE_KEEPS_TYPE =
  'This person has the Department Head login role, which is only for Full-time employees. The Super Admin must change the login role first; then the employment type can be changed.'

const ROLE_HINT =
  'HR and Department Heads also keep their own attendance, leave and roster. Department Head is only for Full-time employees.'


// ********** CHOICE VALIDATION: Dropdown-এর selected value allowed options-এর মধ্যে আছে কি না check করে **********

function choice(labels, message) {
  return z.string().refine(
    (value) => Object.keys(labels).includes(value),
    message,
  )
}


// ********** EDIT FORM VALIDATION: Existing employee-এর information update করার validation rules **********

const editSchema = z.object({
  firstName: nameField('First name'),
  lastName: nameField('Last name'),
  email: emailField,

  gender: choice(GENDER_LABELS, 'Select a gender'),

  // Existing পুরোনো employee-এর religion empty থাকলেও অন্য information update করা যাবে।
  religion: z.string(),

  phone: requiredPhone,

  // Department আগে select করতে হবে।
  department: z.string().min(1, 'Select a department or Company level'),

  // Department অনুযায়ী employee-এর designation select করতে হবে।
  designation: z.string().min(1, 'Select a designation'),

  employmentType: choice(
    EMPLOYMENT_TYPE_LABELS,
    'Select an employment type',
  ),

  // On leave আলাদা dropdown choice নয়; approved leave থেকে automatically আসে।
  employmentStatus: choice(
    STATUS_CHOICE_LABELS,
    'Select a job status',
  ),

  joiningDate: requiredDate('Joining date'),

  // Resigned অথবা Terminated হলে last working day প্রয়োজন হতে পারে।
  lastWorkingDay: z.string(),

  address: addressField,
  permanentAddress: addressField,
  dateOfBirth: optionalPastDate,

  emergencyContact: emergencyContactField,
  family: familyField,

  // Login role-এর permission backend-এও verify করা হয়।
  role: z.string(),
})


// ********** CREATE FORM VALIDATION: New employee তৈরি করার অতিরিক্ত validation rules **********
// Edit-এর সব rules থাকবে, তার সঙ্গে temporary password এবং required religion যোগ হবে।

const createSchema = editSchema.extend({
  password: strongPassword,

  // New employee-এর religion অবশ্যই select করতে হবে।
  religion: choice(RELIGION_LABELS, 'Select a religion'),
})


// ********** EMPTY FORM VALUES: New employee form-এর initial empty data **********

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

  emergencyContact: {
    name: '',
    phone: '',
    relationship: '',
  },

  family: {
    fatherName: '',
    motherName: '',
    spouseName: '',
    numberOfChildren: '',
  },

  role: 'employee',
}


// ********** STATUS CONVERSION: Database-এর employment status form dropdown-এর value-তে convert করে **********
// Resigned এবং Terminated অপরিবর্তিত থাকে।
// অন্য status form-এ Active হিসেবে দেখানো হয়।

function statusChoiceFrom(employmentStatus) {
  if (
    employmentStatus === 'resigned' ||
    employmentStatus === 'terminated'
  ) {
    return employmentStatus
  }

  return 'active'
}


// ********** EXISTING EMPLOYEE DATA CONVERSION: Backend data form-এর default values-এ সাজায় **********************
// Edit mode-এ employee-এর আগের information input field-এ দেখানোর জন্য ব্যবহার হয়।

function valuesFrom(employee) {
  const contact = employee.emergencyContact || {}

  // Employee-এর department ID অথবা Company level value নির্ধারণ করে।
  let departmentId = ''

  if (employee.department) {
    departmentId = employee.department.id
  } else if (
    employee.designation &&
    employee.designation.isCompanyLevel
  ) {
    departmentId = COMPANY_LEVEL
  }

  // Existing designation-এর ID নেয়।
  let designationId = ''

  if (employee.designation) {
    designationId = employee.designation.id
  }

  // Linked login account-এর role নেয়।
  let role = 'employee'

  if (employee.account && employee.account.role) {
    role = employee.account.role.key
  }

  return {
    firstName: employee.firstName,
    lastName: employee.lastName,
    email: employee.email,

    gender: employee.gender || '',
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

    emergencyContact: {
      name: contact.name || '',
      phone: contact.phone || '',
      relationship: contact.relationship || '',
    },

    family: familyForForm(employee.family),

    role: role,
  }
}


// ********** FORM FIELD NAMES: Form-এর field names-এর list তৈরি করে *************************
// Backend validation error সঠিক field-এ দেখাতে ব্যবহার হয়।

const FORM_FIELDS = Object.keys(EMPTY)


// ********** FORM HINT MESSAGES: Input field-এর নিচে helpful information দেখানোর text **********

const RELIGION_HINT =
  'Used only for religion-specific holidays. Shown only on this employee\'s details.'

const AUTOMATIC_ID_HINT =
  'Employee ID will be assigned automatically when you save.'

const LAST_DAY_HINT =
  'The last day this person worked.'

const STATUS_HINT =
  'Resigned or Terminated blocks login. On leave is shown automatically from approved leave.'


// ********** OPTION LIST: Dropdown-এর options dynamically তৈরি করে *******************

function OptionList({ labels, placeholder }) {
  return (
    <>
      {placeholder ? (
        <option value="">{placeholder}</option>
      ) : null}

      {Object.entries(labels).map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </>
  )
}


// ********** ASSIGNMENT OPTIONS: Department অথবা Designation dropdown-এর options তৈরি করে **********
// Active options দেখায়। Existing employee-এর current option inactive হলেও list-এ রাখে।

function assignmentOptions(listQuery, current) {
  const options = []
  let currentIsListed = false

  if (listQuery.data) {
    for (const item of listQuery.data.items) {
      options.push({
        id: item.id,
        name: item.name,
      })

      if (current && item.id === current.id) {
        currentIsListed = true
      }
    }
  }

  // Current option inactive হয়ে গেলে সেটাও edit form-এ দেখানো হয়।
  if (current && !currentIsListed) {
    let name = current.name

    if (!current.isActive) {
      name = name + ' (inactive)'
    }

    options.push({
      id: current.id,
      name: name,
    })
  }

  return options
}


// ********** EMPTY DROPDOWN TEXT: Dropdown loading অথবা empty হলে placeholder message দেখায় **********

function emptyChoiceText(listQuery, loadingText, noneText) {
  if (listQuery.isLoading) {
    return loadingText
  }

  return noneText
}


// ********** DROPDOWN HINT: Department বা Designation load না হলে helpful message দেখায় **********

function assignmentHint(listQuery, options, failedText, emptyText) {
  if (listQuery.isError) {
    return failedText
  }

  if (listQuery.data && options.length === 0) {
    return emptyText
  }

  return undefined
}


// ********** EMPLOYEE FORM COMPONENT: Create এবং Edit-এর মূল form functionality **********
// employee prop থাকলে Edit mode, null হলে Create mode।

function EmployeeForm({ employee }) {
  const isEdit = Boolean(employee)

  const navigate = useNavigate()

  // Logged-in user Super Admin কি না check করে।
  const { isSuperAdmin } = useSession()

  // শুধু active departments dropdown-এ আনে।
  const departments = useListDepartmentsQuery({
    status: 'active',
    limit: 100,
    sort: 'name',
  })

  // Employee create এবং update API mutations।
  const [createEmployee] = useCreateEmployeeMutation()
  const [updateEmployee] = useUpdateEmployeeMutation()

  // API submission-এর general error রাখে।
  const [formError, setFormError] = useState(null)


  // ********** CREATE / EDIT CONFIGURATION: দুই mode-এর আলাদা initial settings **********

  let schema = createSchema
  let startValues = EMPTY

  let identityText =
    'The Employee ID is assigned automatically when you save. It is permanent and never reused.'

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


  // ********** REACT HOOK FORM: Input registration, validation এবং form state manage করে **********

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,

    formState: {
      errors,
      dirtyFields,
      isSubmitting,
      isDirty,
    },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: startValues,
    mode: 'onTouched',
  })


  // ********** WATCH FORM VALUES: Department, job status, role এবং employment type-এর changes observe করে **********

  const selectedDepartment = useWatch({
    control,
    name: 'department',
  })

  const selectedStatus = useWatch({
    control,
    name: 'employmentStatus',
  })

  // Employee Resigned অথবা Terminated হলে true।
  const hasLeft =
    selectedStatus === 'resigned' ||
    selectedStatus === 'terminated'

  const selectedRole = useWatch({
    control,
    name: 'role',
  })

  const selectedType = useWatch({
    control,
    name: 'employmentType',
  })


  // ********** DEPARTMENT HEAD CHECK: Employee বর্তমানে department head কি না check করে **********

  let employeeDepartmentId = null

  if (isEdit && employee.department) {
    employeeDepartmentId = employee.department.id
  }

  const ownDepartment = useGetDepartmentQuery(
    employeeDepartmentId,
    {
      skip: employeeDepartmentId === null,
    },
  )

  const isHead = Boolean(
    ownDepartment.data &&
    ownDepartment.data.head &&
    ownDepartment.data.head.id === employee.id
  )


  // ********** HEADSHIP CHANGE CHECK: Employee-এর Department Head position remove হবে কি না check করে **********

  const losesHeadship =
    isHead &&
    (
      selectedDepartment !== startValues.department ||
      hasLeft ||
      selectedRole !== 'department_head'
    )


  // ********** CONFIRMATION STATE: Department Head position remove করার আগে confirmation-এর জন্য values রাখে **********

  const [valuesToConfirm, setValuesToConfirm] = useState(null)


  // ********** DESIGNATION QUERY: Selected department-এর active designations load করে **********
  // Department select না করা পর্যন্ত designation API call skip থাকে।

  const designations = useListDesignationsQuery(
    {
      status: 'active',
      departmentId: selectedDepartment,
      limit: 100,
      sort: 'name',
    },
    {
      skip: !selectedDepartment,
    },
  )


  // ********** FIELD ERROR MAPPING: প্রতিটি form field-এর validation error বের করে **********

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


  // ********** RELIGION PLACEHOLDER: Create এবং Edit mode অনুযায়ী religion dropdown-এর placeholder ঠিক করে **********

  let religionPlaceholder = 'Select…'

  if (isEdit && employee.religion) {
    religionPlaceholder = null
  } else if (isEdit) {
    religionPlaceholder = 'Not set yet'
  }


  // ********** CURRENT ASSIGNMENTS: Existing employee-এর বর্তমান department ও designation নেয় **********

  let currentDepartment = null
  let currentDesignation = null

  if (isEdit) {
    currentDepartment = employee.department
    currentDesignation = employee.designation
  }


  // ********** KEEP CURRENT DESIGNATION: Existing department একই থাকলে current designation list-এ রাখে **********

  let keptDesignation = null

  if (
    isEdit &&
    selectedDepartment !== '' &&
    selectedDepartment === startValues.department
  ) {
    keptDesignation = currentDesignation
  }


  // ********** DROPDOWN DATA: Department এবং Designation-এর options ও helper messages তৈরি করে **********

  const departmentOptions = assignmentOptions(
    departments,
    currentDepartment,
  )

  const designationOptions = assignmentOptions(
    designations,
    keptDesignation,
  )

  const departmentHint = assignmentHint(
    departments,
    departmentOptions,
    'Departments could not be loaded.',
    'No active departments yet.',
  )

  const designationHint = assignmentHint(
    designations,
    designationOptions,
    'Designations could not be loaded.',
    'No active designations here yet.',
  )


  // ********** DESIGNATION PLACEHOLDER: Department select করার status অনুযায়ী dropdown message দেখায় **********

  let designationEmptyText = 'Select a department first'

  if (selectedDepartment) {
    designationEmptyText = emptyChoiceText(
      designations,
      'Loading designations…',
      'Select a designation…',
    )
  }


  // ********** CLEAR DESIGNATION: Department change হলে আগের designation reset করে **********
  // কারণ একটি designation নির্দিষ্ট department-এর সঙ্গে connected থাকে।

  function clearDesignation() {
    setValue('designation', '', {
      shouldDirty: true,
    })
  }


  // ********** FORM SUBMIT: Validation এবং business rules check করার পর save শুরু করে **********

  async function onSubmit(values) {
    setFormError(null)

    // ********** LAST WORKING DAY VALIDATION: Resigned অথবা Terminated হলে last working day check করে **********

    if (
      hasLeft &&
      values.lastWorkingDay === '' &&
      (!isEdit || dirtyFields.employmentStatus)
    ) {
      setError('lastWorkingDay', {
        message: 'Enter the last working day',
      })

      return
    }


    // ********** DEPARTMENT HEAD ELIGIBILITY: শুধু Full-time employee Department Head হতে পারে **********

    const typeChanged =
      !isEdit || Boolean(dirtyFields.employmentType)

    const roleChanged =
      !isEdit || Boolean(dirtyFields.role)

    if (
      !canBeDepartmentHead(values.employmentType) &&
      (typeChanged || roleChanged)
    ) {
      // Department Head-এর employment type change করতে চাইলে warning/error দেখায়।
      if (isHead && typeChanged) {
        setError('employmentType', {
          message:
            'This person is the head of ' +
            ownDepartment.data.name +
            '. Only Full-time employees can be department heads, so remove them as head on the Departments page (and change their login role) before changing the employment type.',
        })

        return
      }

      // Non-full-time employee-এর জন্য Department Head role block করে।
      if (values.role === 'department_head') {
        if (roleChanged) {
          setError('role', {
            message: HEAD_ROLE_NOT_ALLOWED,
          })
        } else {
          setError('employmentType', {
            message: HEAD_ROLE_KEEPS_TYPE,
          })
        }

        return
      }
    }


    // ********** HEADSHIP CONFIRMATION: Save করলে Department Head position remove হলে আগে confirmation চায় **********

    if (losesHeadship) {
      setValuesToConfirm(values)
      return
    }

    await save(values)
  }


  // ********** CONFIRM SAVE: Confirmation dialog-এ agree করলে save operation চালায় **********

  async function confirmSave() {
    const values = valuesToConfirm

    setValuesToConfirm(null)

    await handleSubmit(() => save(values))()
  }


  // ********** SAVE FUNCTION: Create অথবা Edit অনুযায়ী backend API call করে **********

  async function save(values) {
    try {

      // ********** EDIT MODE: শুধু পরিবর্তিত field backend-এ PATCH request হিসেবে পাঠায় **********

      if (isEdit) {
        const changes = {}

        // dirtyFields-এর মধ্যে শুধু যেসব field পরিবর্তন হয়েছে সেগুলো নেওয়া হয়।
        for (const key of Object.keys(dirtyFields)) {
          changes[key] = values[key]
        }


        // ********** DATE CONVERSION: Empty date of birth backend-এ null হিসেবে পাঠায় **********

        if (
          'dateOfBirth' in changes &&
          changes.dateOfBirth === ''
        ) {
          changes.dateOfBirth = null
        }


        // ********** LAST WORKING DAY HANDLING: Active employee-এর last working day পাঠানো হয় না **********

        if (!hasLeft) {
          delete changes.lastWorkingDay
        }

        if (
          'lastWorkingDay' in changes &&
          changes.lastWorkingDay === ''
        ) {
          changes.lastWorkingDay = null
        }


        // ********** COMPANY LEVEL CONVERSION: Company-level designation-এর department null করে **********

        if (
          'department' in changes &&
          changes.department === COMPANY_LEVEL
        ) {
          changes.department = null
        }


        // ********** FAMILY DATA CONVERSION: Family-এর যেকোনো অংশ পরিবর্তন হলে পুরো family object format করে **********

        if ('family' in changes) {
          changes.family = familyForApi(values.family)
        }


        // ********** NO CHANGE CHECK: কোনো field পরিবর্তন না হলে API call না করে profile-এ ফিরে যায় **********

        if (Object.keys(changes).length === 0) {
          navigate('/employees/' + employee.id)
          return
        }


        // ********** UPDATE API: Employee ID এবং changed fields backend-এ পাঠায় **********

        await updateEmployee({
          id: employee.id,
          changes: changes,
        }).unwrap()

        toast.success('Employee updated')

        // Update successful হলে employee profile-এ ফিরে যায়।
        navigate('/employees/' + employee.id)


      // ********** CREATE MODE: নতুন employee-এর complete data POST request হিসেবে পাঠায় **********

      } else {
        const body = { ...values }


        // ********** OPTIONAL DATE HANDLING: Empty optional date fields request থেকে বাদ দেয় **********

        if (body.dateOfBirth === '') {
          delete body.dateOfBirth
        }

        if (!hasLeft || body.lastWorkingDay === '') {
          delete body.lastWorkingDay
        }


        // ********** COMPANY LEVEL CONVERSION: Company-level position-এর department null করে **********

        if (body.department === COMPANY_LEVEL) {
          body.department = null
        }


        // ********** FAMILY DATA CONVERSION: Family information API-এর expected format-এ convert করে **********

        body.family = familyForApi(body.family)


        // ********** CREATE API: Employee record এবং linked login account তৈরি করতে backend-এ data পাঠায় **********

        const created = await createEmployee(body).unwrap()


        // ********** SUCCESS MESSAGE: Created employee-এর ID এবং login email দেখায় **********

        toast.success(
          'Employee #' + created.employeeCode + ' created',
          {
            description:
              'Login account ' +
              created.email +
              ' must change the temporary password at first login.',
          },
        )


        // ********** CREATED PROFILE NAVIGATION: নতুন employee-এর profile-এ নিয়ে যায় **********

        navigate('/employees/' + created.id)
      }

    } catch (error) {

      // ********** API ERROR HANDLING: Backend error normalize করে form-এ দেখায় **********

      const problem = normalizeError(error)

      const shown = applyFieldErrors(
        problem.fieldErrors,
        setError,
        FORM_FIELDS,
      )

      setFormError(
        shown
          ? 'Please correct the highlighted fields.'
          : problem.message,
      )

      // Error হলে user-কে page-এর উপরের দিকে নিয়ে যায়।
      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      })
    }
  }


  // ********** DEPARTMENT HEAD WARNING: Headship change হলে warning message তৈরি করে **********

  let headWarning = ''

  if (losesHeadship) {
    headWarning =
      'Saving will remove ' +
      fullName(employee) +
      ' as head of ' +
      ownDepartment.data.name +
      '. The department will have no head until a new one is assigned.'

  } else if (isHead) {
    headWarning =
      fullName(employee) +
      ' leads the ' +
      ownDepartment.data.name +
      ' department. Changing the department, the login role, or the job status to Resigned or Terminated removes them as head. Their employment type must stay Full-time while they are head.'
  }


  // ********** FOOTER STATUS: Form-এর error এবং unsaved changes অনুযায়ী footer message দেখায় **********

  const hasErrors = Object.keys(errors).length > 0

  let footerText = 'Fields marked * are required.'

  if (hasErrors) {
    footerText = 'Please correct the highlighted fields.'
  } else if (isEdit && isDirty) {
    footerText = 'You have unsaved changes.'
  } else if (isEdit) {
    footerText = 'No changes yet.'
  }


  // ********** FORM UI: Employee-এর personal, job, contact এবং family information-এর form layout **********

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
    >
      <Card>
        <CardContent className="flex flex-col gap-8 p-5 sm:p-6">

          {/* ********** GENERAL FORM ERROR: Backend submission error থাকলে উপরে alert দেখায় ********** */}
          {formError ? (
            <Alert variant="danger">
              {formError}
            </Alert>
          ) : null}


          {/* ********** PERSONAL DETAILS SECTION: Employee ID, DOB, name, gender এবং religion ********** */}

          <FormSection
            title="Personal details"
            description={identityText}
          >

            {/* ********** EMPLOYEE ID: Edit mode-এ existing ID দেখায়, Create mode-এ automatic assignment দেখায় ********** */}

            {isEdit ? (
              <FormField
                id="employeeCode"
                label="Employee ID"
              >
                <Input
                  id="employeeCode"
                  value={'#' + employee.employeeCode}
                  disabled
                  readOnly
                />
              </FormField>
            ) : (
              <FormField
                id="employeeCode"
                label="Employee ID"
                hint={AUTOMATIC_ID_HINT}
              >
                <Input
                  {...fieldA11y(
                    'employeeCode',
                    undefined,
                    AUTOMATIC_ID_HINT,
                  )}
                  value="Assigned automatically"
                  disabled
                  readOnly
                />
              </FormField>
            )}


            {/* ********** DATE OF BIRTH: Employee-এর জন্মতারিখ input ********** */}
            <FormField
              id="dateOfBirth"
              label="Date of birth"
              error={errorText.dateOfBirth}
            >
              <Input
                type="date"
                {...fieldA11y(
                  'dateOfBirth',
                  errorText.dateOfBirth,
                )}
                {...register('dateOfBirth')}
              />
            </FormField>


            {/* ********** FIRST NAME: Employee-এর first name input ********** */}
            <FormField
              id="firstName"
              label="First name"
              error={errorText.firstName}
              required
            >
              <Input
                autoComplete="off"
                {...fieldA11y(
                  'firstName',
                  errorText.firstName,
                )}
                {...register('firstName')}
              />
            </FormField>


            {/* ********** LAST NAME: Employee-এর last name input ********** */}
            <FormField
              id="lastName"
              label="Last name"
              error={errorText.lastName}
              required
            >
              <Input
                autoComplete="off"
                {...fieldA11y(
                  'lastName',
                  errorText.lastName,
                )}
                {...register('lastName')}
              />
            </FormField>


            {/* ********** GENDER: Gender dropdown ********** */}
            <FormField
              id="gender"
              label="Gender"
              error={errorText.gender}
              required
            >
              <NativeSelect
                {...fieldA11y(
                  'gender',
                  errorText.gender,
                )}
                {...register('gender')}
              >
                <OptionList
                  labels={GENDER_LABELS}
                  placeholder="Select…"
                />
              </NativeSelect>
            </FormField>


            {/* ********** RELIGION: Religion dropdown এবং validation hint ********** */}
            <FormField
              id="religion"
              label="Religion"
              error={errorText.religion}
              hint={RELIGION_HINT}
              required={religionPlaceholder !== 'Not set yet'}
            >
              <NativeSelect
                {...fieldA11y(
                  'religion',
                  errorText.religion,
                  RELIGION_HINT,
                )}
                {...register('religion')}
              >
                <OptionList
                  labels={RELIGION_LABELS}
                  placeholder={religionPlaceholder}
                />
              </NativeSelect>
            </FormField>

          </FormSection>


          {/* ********** DEPARTMENT HEAD ALERT: Employee department head হলে relevant warning দেখায় ********** */}

          {isHead ? (
            <Alert
              variant={losesHeadship ? 'warning' : 'info'}
            >
              {headWarning}
            </Alert>
          ) : null}


          {/* ********** JOB SECTION: Department, designation, joining date এবং employment information ********** */}

          <FormSection
            title="Job"
            description="The department decides which designations can be chosen."
          >

            {/* ********** DEPARTMENT: Department dropdown; change হলে designation reset হয় ********** */}
            <FormField
              id="department"
              label="Department"
              error={errorText.department}
              hint={departmentHint}
              required
            >
              <NativeSelect
                {...fieldA11y(
                  'department',
                  errorText.department,
                  departmentHint,
                )}
                {...register('department', {
                  onChange: clearDesignation,
                })}
              >
                <option value="">
                  {emptyChoiceText(
                    departments,
                    'Loading departments…',
                    'Select a department…',
                  )}
                </option>

                <option value={COMPANY_LEVEL}>
                  Company level (no department)
                </option>

                {departmentOptions.map((option) => (
                  <option
                    key={option.id}
                    value={option.id}
                  >
                    {option.name}
                  </option>
                ))}
              </NativeSelect>
            </FormField>


            {/* ********** DESIGNATION: Selected department অনুযায়ী designation dropdown ********** */}
            <FormField
              id="designation"
              label="Designation"
              error={errorText.designation}
              hint={designationHint}
              required
            >
              <NativeSelect
                {...fieldA11y(
                  'designation',
                  errorText.designation,
                  designationHint,
                )}
                {...register('designation')}
              >
                <option value="">
                  {designationEmptyText}
                </option>

                {designationOptions.map((option) => (
                  <option
                    key={option.id}
                    value={option.id}
                  >
                    {option.name}
                  </option>
                ))}
              </NativeSelect>
            </FormField>


            {/* ********** JOINING DATE: Employee-এর company-তে যোগদানের তারিখ ********** */}
            <FormField
              id="joiningDate"
              label="Joining date"
              error={errorText.joiningDate}
              required
            >
              <Input
                type="date"
                {...fieldA11y(
                  'joiningDate',
                  errorText.joiningDate,
                )}
                {...register('joiningDate')}
              />
            </FormField>


            {/* ********** EMPLOYMENT TYPE: Full-time অথবা অন্য employment type select করে ********** */}
            <FormField
              id="employmentType"
              label="Employment type"
              error={errorText.employmentType}
              required
            >
              <NativeSelect
                {...fieldA11y(
                  'employmentType',
                  errorText.employmentType,
                )}
                {...register('employmentType')}
              >
                <OptionList
                  labels={EMPLOYMENT_TYPE_LABELS}
                  placeholder="Select…"
                />
              </NativeSelect>
            </FormField>


            {/* ********** EMPLOYMENT STATUS: Active, Resigned অথবা Terminated status select করে ********** */}
            <FormField
              id="employmentStatus"
              label="Job status"
              error={errorText.employmentStatus}
              hint={STATUS_HINT}
              required
            >
              <NativeSelect
                {...fieldA11y(
                  'employmentStatus',
                  errorText.employmentStatus,
                  STATUS_HINT,
                )}
                {...register('employmentStatus')}
              >
                <OptionList
                  labels={STATUS_CHOICE_LABELS}
                />
              </NativeSelect>
            </FormField>


            {/* ********** LAST WORKING DAY: Resigned অথবা Terminated হলে এই date field দেখায় ********** */}
            {hasLeft ? (
              <FormField
                id="lastWorkingDay"
                label="Last working day"
                error={errorText.lastWorkingDay}
                hint={LAST_DAY_HINT}
                required
              >
                <Input
                  type="date"
                  {...fieldA11y(
                    'lastWorkingDay',
                    errorText.lastWorkingDay,
                    LAST_DAY_HINT,
                  )}
                  {...register('lastWorkingDay')}
                />
              </FormField>
            ) : null}

          </FormSection>


          {/* ********** CONTACT SECTION: Email, phone, present address এবং permanent address ********** */}

          <FormSection title="Contact">

            {/* ********** EMAIL: Employee-এর email এবং login email input ********** */}
            <FormField
              id="email"
              label="Email"
              error={errorText.email}
              hint={emailHint}
              required
            >
              <Input
                type="email"
                autoComplete="off"
                {...fieldA11y(
                  'email',
                  errorText.email,
                  emailHint,
                )}
                {...register('email')}
              />
            </FormField>


            {/* ********** PHONE: Employee-এর phone number input ********** */}
            <FormField
              id="phone"
              label="Phone"
              error={errorText.phone}
              required
            >
              <Input
                type="tel"
                {...fieldA11y(
                  'phone',
                  errorText.phone,
                )}
                {...register('phone')}
              />
            </FormField>


            {/* ********** PRESENT ADDRESS: Employee-এর বর্তমান ঠিকানা ********** */}
            <FormField
              id="address"
              label="Present address"
              error={errorText.address}
            >
              <Textarea
                rows={2}
                {...fieldA11y(
                  'address',
                  errorText.address,
                )}
                {...register('address')}
              />
            </FormField>


            {/* ********** PERMANENT ADDRESS: Employee-এর স্থায়ী ঠিকানা ********** */}
            <FormField
              id="permanentAddress"
              label="Permanent address"
              error={errorText.permanentAddress}
            >
              <Textarea
                rows={2}
                {...fieldA11y(
                  'permanentAddress',
                  errorText.permanentAddress,
                )}
                {...register('permanentAddress')}
              />
            </FormField>

          </FormSection>


          {/* ********** EMERGENCY CONTACT SECTION: জরুরি প্রয়োজনে যোগাযোগের ব্যক্তির information ********** */}

          <FormSection
            title="Emergency contact"
            description="Optional. The person to call in an emergency."
          >

            {/* ********** EMERGENCY CONTACT NAME: Contact person's name ********** */}
            <FormField
              id="ec-name"
              label="Name"
              error={errorText.contactName}
            >
              <Input
                {...fieldA11y(
                  'ec-name',
                  errorText.contactName,
                )}
                {...register('emergencyContact.name')}
              />
            </FormField>


            {/* ********** EMERGENCY CONTACT RELATIONSHIP: Employee-এর সঙ্গে relation ********** */}
            <FormField
              id="ec-relationship"
              label="Relationship"
              error={errorText.contactRelationship}
            >
              <Input
                {...fieldA11y(
                  'ec-relationship',
                  errorText.contactRelationship,
                )}
                {...register('emergencyContact.relationship')}
              />
            </FormField>


            {/* ********** EMERGENCY CONTACT PHONE: Emergency contact-এর phone number ********** */}
            <FormField
              id="ec-phone"
              label="Phone"
              error={errorText.contactPhone}
            >
              <Input
                type="tel"
                {...fieldA11y(
                  'ec-phone',
                  errorText.contactPhone,
                )}
                {...register('emergencyContact.phone')}
              />
            </FormField>

          </FormSection>


          {/* ********** FAMILY SECTION: Employee-এর father, mother, spouse এবং children information ********** */}

          <FormSection
            title="Family"
            description="Optional. The employee can also fill this in on My Personnel Information."
          >

            {/* ********** FATHER NAME: Employee-এর father's name ********** */}
            <FormField
              id="family-father"
              label="Father's name"
              error={errorText.fatherName}
            >
              <Input
                {...fieldA11y(
                  'family-father',
                  errorText.fatherName,
                )}
                {...register('family.fatherName')}
              />
            </FormField>


            {/* ********** MOTHER NAME: Employee-এর mother's name ********** */}
            <FormField
              id="family-mother"
              label="Mother's name"
              error={errorText.motherName}
            >
              <Input
                {...fieldA11y(
                  'family-mother',
                  errorText.motherName,
                )}
                {...register('family.motherName')}
              />
            </FormField>


            {/* ********** SPOUSE NAME: Employee-এর spouse name ********** */}
            <FormField
              id="family-spouse"
              label="Spouse's name"
              error={errorText.spouseName}
            >
              <Input
                {...fieldA11y(
                  'family-spouse',
                  errorText.spouseName,
                )}
                {...register('family.spouseName')}
              />
            </FormField>


            {/* ********** NUMBER OF CHILDREN: Employee-এর children count ********** */}
            <FormField
              id="family-children"
              label="Number of children"
              error={errorText.numberOfChildren}
            >
              <Input
                inputMode="numeric"
                {...fieldA11y(
                  'family-children',
                  errorText.numberOfChildren,
                )}
                {...register('family.numberOfChildren')}
              />
            </FormField>

          </FormSection>


          {/* ********** LOGIN ACCOUNT SECTION: Login role এবং temporary password manage করে ********** */}
          {/* Super Admin role select করতে পারে। Create mode-এ temporary password দিতে হয়। */}

          {!isEdit || isSuperAdmin ? (
            <FormSection
              title="Login account"
              description="The person logs in with the email above. A temporary password must be replaced at first login."
            >

              {/* ********** LOGIN ROLE: Super Admin-এর জন্য role selection dropdown ********** */}
              {isSuperAdmin ? (
                <FormField
                  id="role"
                  label="Login role"
                  error={errorText.role}
                  hint={ROLE_HINT}
                  required
                >
                  <NativeSelect
                    {...fieldA11y(
                      'role',
                      errorText.role,
                      true,
                    )}
                    {...register('role')}
                  >
                    <OptionList
                      labels={loginRoleLabels(
                        selectedType,
                        selectedRole,
                      )}
                    />
                  </NativeSelect>
                </FormField>
              ) : null}


              {/* ********** TEMPORARY PASSWORD: শুধু নতুন employee তৈরি করার সময় password input দেখায় ********** */}
              {!isEdit ? (
                <FormField
                  id="password"
                  label="Temporary password"
                  error={errorText.password}
                  hint={PASSWORD_HINT}
                  required
                >
                  <PasswordInput
                    autoComplete="new-password"
                    {...fieldA11y(
                      'password',
                      errorText.password,
                      PASSWORD_HINT,
                    )}
                    {...register('password')}
                  />
                </FormField>
              ) : null}

            </FormSection>
          ) : null}

        </CardContent>


        {/* ********** FORM FOOTER: Unsaved changes message, Cancel এবং Save/Create button ********** */}
        {/* Long form scroll করার সময় footer নিচে visible থাকে। */}

        <CardFooter className="sticky bottom-0 z-10 flex-wrap justify-between rounded-b-lg bg-card">

          {/* ********** FORM STATUS MESSAGE: Required fields, validation error অথবা unsaved changes দেখায় ********** */}
          <p
            className={
              hasErrors
                ? 'text-sm text-danger'
                : 'text-sm text-muted-foreground'
            }
            aria-live="polite"
          >
            {footerText}
          </p>


          <div className="flex items-center gap-2">

            {/* ********** CANCEL BUTTON: Current form থেকে আগের page-এ ফিরে যায় ********** */}
            <Button
              asChild
              variant="outline"
            >
              <Link to={cancelLink}>
                Cancel
              </Link>
            </Button>


            {/* ********** SUBMIT BUTTON: Create অথবা Update request submit করে ********** */}
            <Button
              type="submit"
              disabled={isSubmitting || (isEdit && !isDirty)}
            >
              {isSubmitting ? (
                <Loader2Icon
                  className="animate-spin"
                  aria-hidden="true"
                />
              ) : null}

              {submitText}
            </Button>

          </div>
        </CardFooter>

      </Card>


      {/* ********** DEPARTMENT HEAD CONFIRMATION DIALOG: Headship remove হওয়ার আগে confirmation নেয় ********** */}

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


// ********** EMPLOYEE FORM PAGE: URL দেখে Create অথবা Edit mode select করে **********

export default function EmployeeFormPage() {

  // ********** URL PARAMETER: Edit URL থেকে employee ID নেয় **********

  const { id } = useParams()

  const isEdit = Boolean(id)


  // ********** EMPLOYEE DATA FETCH: Edit mode-এ নির্দিষ্ট employee-এর existing data backend থেকে আনে **********
  // Create mode-এ skip true থাকায় employee fetch API call হয় না।

  const employeeQuery = useGetEmployeeQuery(
    id,
    {
      skip: !isEdit,
    },
  )


  // ********** BACK NAVIGATION: Create এবং Edit mode অনুযায়ী back link তৈরি করে **********

  let backTo = '/employees'
  let backText = 'Employees'

  if (isEdit) {
    backTo = '/employees/' + id
    backText = 'Back to employee'
  }


  // ********** BACK LINK UI: আগের employee page-এ ফিরে যাওয়ার link **********

  const back = (
    <Link
      to={backTo}
      className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground"
    >
      <ArrowLeftIcon
        className="size-3.5"
        aria-hidden="true"
      />

      {backText}
    </Link>
  )


  // ********** LOADING & ERROR HANDLING: Employee data আসা পর্যন্ত loading অথবা error UI দেখায় **********

  if (
    isEdit &&
    (employeeQuery.isLoading || employeeQuery.isError)
  ) {
    let stateContent

    if (employeeQuery.isLoading) {
      stateContent = <LoadingBlock />
    } else {
      stateContent = (
        <ErrorState
          error={employeeQuery.error}
          onRetry={employeeQuery.refetch}
        />
      )
    }

    return (
      <>
        <PageHeader title="Edit employee">
          {back}
        </PageHeader>

        {stateContent}
      </>
    )
  }


  // ********** CREATE MODE: New employee-এর জন্য empty form render করে **********

  if (!isEdit) {
    return (
      <>
        <PageHeader
          title="New employee"
          description="Creates the employee record and its login account together."
        >
          {back}
        </PageHeader>

        <EmployeeForm
          key="new"
          employee={null}
        />
      </>
    )
  }


  // ********** EDIT MODE: Backend থেকে পাওয়া employee data form component-এ পাঠায় **********

  const employee = employeeQuery.data

  return (
    <>
      <PageHeader
        title={'Edit ' + fullName(employee)}
        description="Changes to name and email are copied to the login account."
      >
        {back}
      </PageHeader>

      <EmployeeForm
        key={employee.id}
        employee={employee}
      />
    </>
  )
}
