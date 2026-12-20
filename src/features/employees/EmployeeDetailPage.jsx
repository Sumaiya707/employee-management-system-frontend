import { ArrowLeftIcon, CalendarClockIcon, CalendarDaysIcon, ChevronRightIcon, KeyRoundIcon, PencilIcon } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { toast } from 'sonner'
import { DetailList } from '@/components/DetailList'
import { PageHeader } from '@/components/PageHeader'
import { ErrorState, LoadingBlock } from '@/components/QueryState'
import { ResetPasswordDialog } from '@/components/ResetPasswordDialog'
import { Section } from '@/components/Section'
import { ActiveBadge, EmploymentStatusBadge } from '@/components/StatusBadges'
import { UserAvatar } from '@/components/UserAvatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useSession } from '@/features/auth/useSession'
import { DepartmentHeadBadge, DepartmentHeadName } from '@/features/departments/DepartmentHeadName'
import { LeaveBalanceTable } from '@/features/leave/LeaveBalanceTable'
import { EMPLOYMENT_TYPE_LABELS, GENDER_LABELS, RELIGION_LABELS, assignmentName, designationLabel, formatDate, formatDateTime, fullName, labelFor } from '@/lib/format'
import { EmployeeDocumentsCard } from './EmployeeDocumentsCard'
import { PersonTabs } from './PersonTabs'
import { useGetEmployeeQuery, useResetEmployeePasswordMutation } from './employeesApi'

function BackLink() {
  return (
    <Link to="/employees" className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground">
      <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
      Employees
    </Link>
  )
}

// A link to this employee's records on another page.
function RecordLink({ to, icon: Icon, label }) {
  return (
    <li>
      <Link
        to={to}
        className="flex items-center gap-3 px-5 py-3 text-sm transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
      >
        <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="flex-1">{label}</span>
        <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </Link>
    </li>
  )
}

export default function EmployeeDetailPage() {
  const { id } = useParams()
  const { can, scope, user, isSuperAdmin } = useSession()
  const employeeQuery = useGetEmployeeQuery(id)
  const [resetPassword] = useResetEmployeePasswordMutation()
  const [resetOpen, setResetOpen] = useState(false)

  // While loading, or if loading failed, show the page header with the back
  // link and, below it, the loading placeholder or the error message.
  if (employeeQuery.isLoading || employeeQuery.isError) {
    let stateContent
    if (employeeQuery.isLoading) {
      stateContent = <LoadingBlock />
    } else {
      stateContent = <ErrorState error={employeeQuery.error} onRetry={employeeQuery.refetch} />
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

  const employee = employeeQuery.data
  const account = employee.account
  const contact = employee.emergencyContact || {}
  // Optional family information (older records have none).
  const family = employee.family || {}
  const name = fullName(employee)
  // The header line under the name: "#01 · IT — Intern" (department and designation;
  // the designation is the position). An older record without a designation shows only "#01".
  let headerText = '#' + employee.employeeCode
  if (employee.designation) {
    headerText = headerText + ' · ' + designationLabel(employee.department, employee.designation)
  }

  // May the logged-in user edit this person and reset their password here?
  // The same rules as the backend (services/employee.service.js, assertMayManage):
  //   - never your own record (use My Profile / change your own password)
  //   - HR manages Employee and Department Head people (backend HR_MANAGED_ROLE_KEYS)
  //   - anyone else (an HR person) only by the Super Admin
  let isOwnRecord = false
  if (account && user && account.id === user.id) {
    isOwnRecord = true
  }
  let isHrPerson = false
  if (account && account.role && account.role.key !== 'employee' && account.role.key !== 'department_head') {
    isHrPerson = true
  }
  let mayManage = true
  if (isOwnRecord) {
    mayManage = false
  } else if (isHrPerson && !isSuperAdmin) {
    mayManage = false
  }

  // Salary and payroll history: the Super Admin for everyone; HR only for Employees
  // and Department Heads (the same rule as the backend, services/salary.service.js).
  const isManagedByHr = Boolean(account && account.role && ['employee', 'department_head'].includes(account.role.key))
  const maySeePay = isSuperAdmin || isManagedByHr

  // The department's name. HR and the Super Admin can open the department.
  const mayOpenDepartment = can('departments:view') && (isSuperAdmin || user.role.key === 'hr')
  let departmentValue = assignmentName(employee.department)
  if (employee.department && mayOpenDepartment) {
    departmentValue = (
      <Link to={'/departments?department=' + employee.department.id} className="text-accent underline-offset-4 hover:underline">
        {assignmentName(employee.department)}
      </Link>
    )
  }

  // The employee's attendance and leave, for users who see everyone's (HR, Super Admin).
  const seesAttendance = can('attendance:view') && scope === 'all'
  const seesLeave = can('leave:view') && scope === 'all'

  // Sections with nothing filled in show one short sentence instead of empty fields.
  const hasContactPerson = Boolean(contact.name || contact.phone || contact.relationship)
  const knowsChildren = family.numberOfChildren !== null && family.numberOfChildren !== undefined
  const hasFamily = Boolean(family.fatherName || family.motherName || family.spouseName || knowsChildren)

  async function submitReset(values) {
    await resetPassword({ id: employee.id, ...values }).unwrap()
    toast.success('Password reset', { description: name + ' must choose a new password at the next login.' })
    setResetOpen(false)
  }

  return (
    <>
      {/* Header: photo (or initials), name, "#01 · Department — Designation" and badges.
          currentStatus: Active, On leave (approved leave today), Resigned or Terminated.
          Login access is changed only through the job status on the Edit page. */}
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
            <DepartmentHeadBadge department={employee.department} employeeId={employee.id} />
            {account && account.mustChangePassword ? <Badge variant="warning">Password change pending</Badge> : null}
          </>
        }
        actions={
          <>
            {can('employees:password') && mayManage ? (
              <Button variant="outline" onClick={() => setResetOpen(true)}>
                <KeyRoundIcon aria-hidden="true" />
                Reset password
              </Button>
            ) : null}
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
      {maySeePay ? <PersonTabs employeeId={employee.id} current="details" /> : null}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="flex flex-col gap-6 xl:col-span-2">
          <Card>
            <Section title="Work" headingLevel="h2" inset sideTitle>
              <DetailList
                items={[
                  { label: 'Department', value: departmentValue },
                  ...(can('departments:view')
                    ? [{ label: 'Department Head', value: <DepartmentHeadName department={employee.department} employeeId={employee.id} linkToHead /> }]
                    : []),
                  { label: 'Designation', value: assignmentName(employee.designation) },
                  { label: 'Employment type', value: labelFor(EMPLOYMENT_TYPE_LABELS, employee.employmentType) },
                  { label: 'Joining date', value: formatDate(employee.joiningDate) },
                  { label: 'Job status', value: <EmploymentStatusBadge status={employee.currentStatus} /> },
                  // Only for someone who left.
                  ...(employee.lastWorkingDay ? [{ label: 'Last working day', value: formatDate(employee.lastWorkingDay) }] : []),
                ]}
              />
            </Section>
            <Section title="Contact" headingLevel="h2" inset sideTitle>
              <DetailList
                items={[
                  { label: 'Email', value: employee.email },
                  { label: 'Phone', value: employee.phone },
                  { label: 'Present address', value: employee.address },
                  { label: 'Permanent address', value: employee.permanentAddress },
                ]}
              />
            </Section>
            <Section title="Personal" headingLevel="h2" inset sideTitle>
              <DetailList
                items={[
                  { label: 'Date of birth', value: employee.dateOfBirth ? formatDate(employee.dateOfBirth) : null },
                  { label: 'Gender', value: labelFor(GENDER_LABELS, employee.gender) },
                  // Older records may not have a religion yet; HR fills it in through Edit.
                  { label: 'Religion', value: employee.religion ? RELIGION_LABELS[employee.religion] : 'Not set' },
                ]}
              />
            </Section>
            <Section title="Emergency contact" headingLevel="h2" inset sideTitle>
              {hasContactPerson ? (
                <DetailList
                  items={[
                    { label: 'Name', value: contact.name },
                    { label: 'Relationship', value: contact.relationship },
                    { label: 'Phone', value: contact.phone },
                  ]}
                />
              ) : (
                <p className="text-sm text-muted-foreground">No emergency contact yet.</p>
              )}
            </Section>
            <Section title="Family" headingLevel="h2" inset sideTitle>
              {hasFamily ? (
                <DetailList
                  items={[
                    { label: "Father's name", value: family.fatherName },
                    { label: "Mother's name", value: family.motherName },
                    { label: "Spouse's name", value: family.spouseName },
                    { label: 'Number of children', value: knowsChildren ? String(family.numberOfChildren) : null },
                  ]}
                />
              ) : (
                <p className="text-sm text-muted-foreground">No family information yet.</p>
              )}
            </Section>
          </Card>
          {/* Documents: HR and Super Admin may view, upload and delete for every employee. */}
          <EmployeeDocumentsCard employeeId={employee.id} canDelete={scope === 'all'} />
          {/* The employee's leave balance, for users who can see everyone's leave (HR, Super Admin). */}
          {seesLeave ? <LeaveBalanceTable employeeId={employee.id} showExport /> : null}
        </div>
        <div className="flex flex-col gap-6">
          {seesAttendance || seesLeave ? (
            <Card>
              <CardHeader>
                <CardTitle>Related records</CardTitle>
              </CardHeader>
              <ul className="mt-3 divide-y border-t">
                {seesAttendance ? <RecordLink to={'/attendance?view=records&employeeId=' + employee.id} icon={CalendarClockIcon} label="Attendance" /> : null}
                {seesLeave ? <RecordLink to={'/leave?view=history&employeeId=' + employee.id} icon={CalendarDaysIcon} label="Leave requests" /> : null}
              </ul>
            </Card>
          ) : null}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Login account</CardTitle>
                <CardDescription>Created together with this record. Uses the employee email.</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {account ? (
                <DetailList
                  className="sm:grid-cols-1"
                  items={[
                    { label: 'Login email', value: account.email },
                    // The login role decides the permissions (changed by the Super Admin on the Edit page).
                    { label: 'Login role', value: account.role ? account.role.name : '—' },
                    // Read only: it follows the job status (Resigned or Terminated blocks login).
                    { label: 'Login access', value: <ActiveBadge isActive={account.isActive} activeText="Allowed" inactiveText="Blocked" /> },
                    { label: 'Password', value: account.mustChangePassword ? 'Temporary: must be changed at next login' : 'Set by the employee' },
                    { label: 'Last login', value: account.lastLoginAt ? formatDateTime(account.lastLoginAt) : 'Never' },
                    { label: 'Record created', value: formatDateTime(employee.createdAt) },
                  ]}
                />
              ) : (
                <p className="text-sm text-muted-foreground">No login account is linked.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ResetPasswordDialog open={resetOpen} onOpenChange={setResetOpen} personName={name} onSubmit={submitReset} />
    </>
  )
}
