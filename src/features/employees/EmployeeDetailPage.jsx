
// Main purpose: Employee Profile page-এর complete information, tabs, actions এবং documents manage করে।

import { ArrowLeftIcon, KeyRoundIcon, PencilIcon } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { toast } from 'sonner'

// ********** SHARED COMPONENTS: Common UI components import **********
import { DetailList } from '@/components/DetailList'
import { PageHeader } from '@/components/PageHeader'
import { ErrorState, LoadingBlock } from '@/components/QueryState'
import { ResetPasswordDialog } from '@/components/ResetPasswordDialog'
import { EmploymentStatusBadge } from '@/components/StatusBadges'
import { UserAvatar } from '@/components/UserAvatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { SegmentedTabs } from '@/components/ui/tabs'

// ********** AUTHENTICATION & EMPLOYEE DATA: Session, department এবং employee-related functions **********
import { useSession } from '@/features/auth/useSession'
import { DepartmentHeadBadge, DepartmentHeadName } from '@/features/departments/DepartmentHeadName'
import {
  EMPLOYMENT_TYPE_LABELS,
  GENDER_LABELS,
  RELIGION_LABELS,
  assignmentName,
  designationLabel,
  formatDate,
  fullName,
  labelFor,
} from '@/lib/format'

// ********** EMPLOYEE FEATURES: Documents component এবং employee API hooks **********
import { EmployeeDocumentsCard } from './EmployeeDocumentsCard'
import { useGetEmployeeQuery, useResetEmployeePasswordMutation } from './employeesApi'

// ********** BACK LINK: Employee Records page-এ ফিরে যাওয়ার link ********************
function BackLink() {
  return (
    <Link
      to="/employees"
      className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground"
    >
      <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
      Employees
    </Link>
  )
}

export default function EmployeeDetailPage() {
  // ********** EMPLOYEE DATA FETCHING: URL থেকে employee ID নিয়ে backend API থেকে details আনে **********
  const { id } = useParams()
  const { can, scope, user, isSuperAdmin } = useSession()
  const employeeQuery = useGetEmployeeQuery(id)

  // ********** PASSWORD RESET: Employee password reset API mutation **********
  const [resetPassword] = useResetEmployeePasswordMutation()
  const [resetOpen, setResetOpen] = useState(false)

  // ********** TAB STATE: কোন employee information tab currently selected আছে সেটা রাখে **********
  const [detailTab, setDetailTab] = useState('work')

  // ********** LOADING & ERROR HANDLING: Employee data আসা পর্যন্ত loading অথবা error UI দেখায় **********
  if (employeeQuery.isLoading || employeeQuery.isError) {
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
        <PageHeader title="Employee">
          <BackLink />
        </PageHeader>

        {stateContent}
      </>
    )
  }

  // ********** EMPLOYEE INFORMATION: API থেকে পাওয়া employee data আলাদা variables-এ রাখে **********
  const employee = employeeQuery.data
  const account = employee.account
  const contact = employee.emergencyContact || {}
  const family = employee.family || {}

  const name = fullName(employee)

  // ********** PROFILE HEADER TEXT: Employee ID, department এবং designation তৈরি করে **********
  let headerText = '#' + employee.employeeCode

  if (employee.designation) {
    headerText =
      headerText +
      ' · ' +
      designationLabel(employee.department, employee.designation)
  }

  // ********** MANAGEMENT PERMISSION: Logged-in user employee-কে edit বা password reset করতে পারবে কি না **********
  // নিজের record নিজে এখান থেকে manage করতে পারবে না।
  // HR Employee এবং Department Head manage করতে পারে।
  // HR-এর নিজের record শুধু Super Admin manage করতে পারে।

  let isOwnRecord = false

  if (account && user && account.id === user.id) {
    isOwnRecord = true
  }

  let isHrPerson = false

  if (
    account &&
    account.role &&
    account.role.key !== 'employee' &&
    account.role.key !== 'department_head'
  ) {
    isHrPerson = true
  }

  let mayManage = true

  if (isOwnRecord) {
    mayManage = false
  } else if (isHrPerson && !isSuperAdmin) {
    mayManage = false
  }

  // ********** DEPARTMENT LINK: Permission থাকলে department name clickable link হয় **********
  const mayOpenDepartment =
    can('departments:view') && (isSuperAdmin || user.role.key === 'hr')

  let departmentValue = assignmentName(employee.department)

  if (employee.department && mayOpenDepartment) {
    departmentValue = (
      <Link
        to={'/departments?department=' + employee.department.id}
        className="text-accent underline-offset-4 hover:underline"
      >
        {assignmentName(employee.department)}
      </Link>
    )
  }

  // ********** EMPTY INFORMATION CHECK: Emergency Contact ও Family information আছে কি না check করে **********
  const hasContactPerson = Boolean(
    contact.name || contact.phone || contact.relationship
  )

  const knowsChildren =
    family.numberOfChildren !== null &&
    family.numberOfChildren !== undefined

  const hasFamily = Boolean(
    family.fatherName ||
    family.motherName ||
    family.spouseName ||
    knowsChildren
  )

  // ****************************************************************
  // ********** EMPLOYEE DETAIL TABS: পাঁচটি tab এবং তাদের information তৈরি করে ***********************
  // ****************************************************************
  const detailTabs = [
    // ********** WORK TAB: Department, designation, employment information দেখায় **********
    {
      value: 'work',
      label: 'Work',
      content: (
        <DetailList
          items={[
            { label: 'Department', value: departmentValue },

            // Permission থাকলে Department Head-এর নাম ও link দেখায়।
            ...(can('departments:view')
              ? [
                  {
                    label: 'Department Head',
                    value: (
                      <DepartmentHeadName
                        department={employee.department}
                        employeeId={employee.id}
                        linkToHead
                      />
                    ),
                  },
                ]
              : []),

            { label: 'Designation', value: assignmentName(employee.designation) },

            {
              label: 'Employment type',
              value: labelFor(EMPLOYMENT_TYPE_LABELS, employee.employmentType),
            },

            { label: 'Joining date', value: formatDate(employee.joiningDate) },

            {
              label: 'Job status',
              value: <EmploymentStatusBadge status={employee.currentStatus} />,
            },

            // Employee চাকরি ছেড়ে গেলে Last working day দেখায়।
            ...(employee.lastWorkingDay
              ? [
                  {
                    label: 'Last working day',
                    value: formatDate(employee.lastWorkingDay),
                  },
                ]
              : []),
          ]}
        />
      ),
    },

    // ********** CONTACT TAB: Employee-এর email, phone ও address দেখায় **********
    {
      value: 'contact',
      label: 'Contact',
      content: (
        <DetailList
          items={[
            { label: 'Email', value: employee.email },
            { label: 'Phone', value: employee.phone },
            { label: 'Present address', value: employee.address },
            { label: 'Permanent address', value: employee.permanentAddress },
          ]}
        />
      ),
    },

    // ********** PERSONAL TAB: Employee-এর personal information দেখায় **********
    {
      value: 'personal',
      label: 'Personal',
      content: (
        <DetailList
          items={[
            {
              label: 'Date of birth',
              value: employee.dateOfBirth
                ? formatDate(employee.dateOfBirth)
                : null,
            },

            {
              label: 'Gender',
              value: labelFor(GENDER_LABELS, employee.gender),
            },

            // পুরোনো record-এ religion না থাকলে Not set দেখায়।
            {
              label: 'Religion',
              value: employee.religion
                ? RELIGION_LABELS[employee.religion]
                : 'Not set',
            },
          ]}
        />
      ),
    },

    // ********** EMERGENCY CONTACT TAB: Emergency contact information দেখায় **********************
    {
      value: 'emergency',
      label: 'Emergency contact',

      content: hasContactPerson ? (
        <DetailList
          items={[
            { label: 'Name', value: contact.name },
            { label: 'Relationship', value: contact.relationship },
            { label: 'Phone', value: contact.phone },
          ]}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          No emergency contact yet.
        </p>
      ),
    },

    // ********** FAMILY TAB: Father, Mother, Spouse ও Children information দেখায় ***********************
    {
      value: 'family',
      label: 'Family',

      content: hasFamily ? (
        <DetailList
          items={[
            { label: "Father's name", value: family.fatherName },
            { label: "Mother's name", value: family.motherName },
            { label: "Spouse's name", value: family.spouseName },

            {
              label: 'Number of children',
              value: knowsChildren
                ? String(family.numberOfChildren)
                : null,
            },
          ]}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          No family information yet.
        </p>
      ),
    },
  ]

  // ********** ACTIVE TAB CONTENT: Selected tab খুঁজে তার information display করার জন্য নেয় ******************
  const activeDetail =
    detailTabs.find((tab) => tab.value === detailTab) || detailTabs[0]

  // ********** RESET PASSWORD FUNCTION: API call করে employee password reset করে *********************
  async function submitReset(values) {
    await resetPassword({ id: employee.id, ...values }).unwrap()

    toast.success('Password reset', {
      description:
        name + ' must choose a new password at the next login.',
    })

    setResetOpen(false)
  }

  return (
    <>
      {/* ****************************************************************
          ********** PROFILE HEADER: Employee photo, name, ID ও status দেখায় **********
          **************************************************************** */}
      <PageHeader
        title={name}
        description={headerText}
        avatar={
          <UserAvatar
            person={employee}
            photoPath={'/employees/' + employee.id + '/photo'}
            photoVersion={account ? account.photoUpdatedAt : null}
            className="size-16 shrink-0 text-xl"
          />
        }
        badges={
          <>
            <EmploymentStatusBadge status={employee.currentStatus} />

            <DepartmentHeadBadge
              department={employee.department}
              employeeId={employee.id}
            />

            {account && account.mustChangePassword ? (
              <Badge variant="warning">
                Password change pending
              </Badge>
            ) : null}
          </>
        }
        actions={
          <>
            {/* ********** RESET PASSWORD ACTION BUTTON: Permission থাকলে password reset button দেখায় ********** */}
            {can('employees:password') && mayManage ? (
              <Button
                variant="outline"
                onClick={() => setResetOpen(true)}
              >
                <KeyRoundIcon aria-hidden="true" />
                Reset password
              </Button>
            ) : null}

            {/* ********** EDIT EMPLOYEE ACTION BUTTON : Permission থাকলে Edit page-এ নিয়ে যায় ************************* */}
            {can('employees:update') && mayManage ? (
              <Button asChild>
                <Link to={'/employees/' + employee.id + '/edit'}>
                  <PencilIcon aria-hidden="true" />
                  Edit
                </Link>
              </Button>
            ) : null}
          </>
        }
      >
        <BackLink />
      </PageHeader>

      <div className="flex flex-col gap-6">

        {/* ****************************************************************
            ********** EMPLOYEE INFORMATION CARD: পাঁচটি tab-এর information দেখায় **********
            **************************************************************** */}

        <Card>
          {/* ********** TAB NAVIGATION: Work, Contact, Personal, Emergency ও Family buttons দেখায় ********** */}
          <div className="border-b border-border/80 px-4 py-3 sm:px-5">
            <SegmentedTabs
              label="Employee details"
              options={detailTabs}
              value={detailTab}
              onChange={setDetailTab}
            />
          </div>

          {/* ********** TAB CONTENT: Selected tab অনুযায়ী information দেখায় ********** */}
          <section
            aria-label={activeDetail.label}
            className="px-4 py-5 sm:px-5"
          >
            {activeDetail.content}
          </section>
        </Card>

        {/* ********** EMPLOYEE DOCUMENTS: Employee-এর documents upload, view, download ও delete manage করে ********** */}
        <EmployeeDocumentsCard
          employeeId={employee.id}
          canDelete={scope === 'all'}
        />
      </div>

      {/* ********** RESET PASSWORD DIALOG: Password reset form ও submission manage করে ********** */}
      <ResetPasswordDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        personName={name}
        onSubmit={submitReset}
      />
    </>
  )
}
