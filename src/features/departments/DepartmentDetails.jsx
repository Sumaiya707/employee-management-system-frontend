// Main purpose: shows one department with its head, employees, designations and management buttons.
// The right side of the Departments page: one department with its head, its
// employees and the buttons to manage it.
import { ArrowLeftIcon, ChevronRightIcon, PencilIcon, PowerIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { ActiveBadge, EmploymentStatusBadge } from '@/components/StatusBadges'
import { UserAvatar } from '@/components/UserAvatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useSession } from '@/features/auth/useSession'
import { useListDesignationsQuery } from '@/features/designations/designationsApi'
import { useListEmployeesQuery } from '@/features/employees/employeesApi'
import { fullName } from '@/lib/format'

// Who leads the department.
function HeadSection({ department, canManage, onSetHead }) {
  const { can } = useSession()
  const head = department.head

  // Shows the head when assigned, with a link to their record if allowed.
  let headContent = <p className="text-sm text-muted-foreground">No Department Head assigned</p>
  if (head) {
    let name = <span className="font-medium">{fullName(head)}</span>
    if (can('employees:view')) {
      name = (
        <Link to={'/employees/' + head.id} className="font-medium hover:underline">
          {fullName(head)}
        </Link>
      )
    }
    headContent = (
      <div className="flex items-center gap-3">
        <UserAvatar person={head} className="size-9" />
        <div className="text-sm">
          {name}
          <p className="text-[13px] text-muted-foreground">ID #{head.employeeCode}</p>
        </div>
      </div>
    )
  }

  return (
    <section className="border-b p-5">
      <h3 className="mb-3 text-[13px] text-muted-foreground">Department Head</h3>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {headContent}
        {/* Opens the dialog to assign or change the head. */}
        {canManage ? (
          <Button variant="outline" size="sm" onClick={onSetHead}>
            {head ? 'Change head' : 'Assign head'}
          </Button>
        ) : null}
      </div>
    </section>
  )
}

// One employee of the department; opens the employee details.
function EmployeeRow({ employee, isHead }) {
  const account = employee.account
  const isHrPerson = Boolean(account && account.role && account.role.key === 'hr')
  return (
    <li>
      <Link
        to={'/employees/' + employee.id}
        className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
      >
        <UserAvatar person={employee} photoPath={'/employees/' + employee.id + '/photo'} photoVersion={account ? account.photoUpdatedAt : null} />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 text-sm font-medium">
            {fullName(employee)}
            {isHead ? <Badge variant="accent">Department Head</Badge> : null}
            {isHrPerson ? <Badge variant="outline">HR</Badge> : null}
          </span>
          <span className="block truncate text-[13px] text-muted-foreground">
            {(employee.designation ? employee.designation.name : 'No designation') + ' · #' + employee.employeeCode}
          </span>
        </span>
        <EmploymentStatusBadge status={employee.currentStatus} />
        <span className="flex w-12 shrink-0 justify-end">
          <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </span>
      </Link>
    </li>
  )
}

// The people who work in the department now.
function EmployeesSection({ department }) {
  // Tracks the current page of active employees in this department.
  const [page, setPage] = useState(1)
  const employees = useListEmployeesQuery({ departmentId: department.id, employmentStatus: 'active', sort: 'employeeCode', page: page, limit: 10 })
  let headId = null
  if (department.head) {
    headId = department.head.id
  }

  // department.employeeCount also counts people who left.
  let countText = ''
  if (employees.data) {
    countText = employees.data.meta.total + ' active'
    const formerCount = department.employeeCount - employees.data.meta.total
    if (formerCount > 0) {
      countText = countText + ', ' + formerCount + ' former'
    }
  }

  return (
    <section>
      <div className="flex items-baseline justify-between gap-3 px-5 pt-5 pb-2">
        <h3 className="text-[13px] text-muted-foreground">Employees</h3>
        <span className="text-[13px] text-muted-foreground">{countText}</span>
      </div>
      {/* Shows loading, error, empty and employee list states. */}
      {employees.isLoading ? <LoadingRows /> : null}
      {employees.isError ? <ErrorState error={employees.error} onRetry={employees.refetch} /> : null}
      {employees.data && employees.data.items.length === 0 ? (
        <EmptyState title="No active employees" text="People appear here when this department is chosen on their employee record." />
      ) : null}
      {employees.data && employees.data.items.length > 0 ? (
        <div aria-busy={employees.isFetching}>
          <div className="flex items-center gap-3 border-b border-border bg-muted px-5 py-2.5 text-xs font-bold tracking-[0.06em] text-foreground uppercase">
            <span className="size-8 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1">Employee</span>
            <span>Status</span>
            <span className="w-12 shrink-0 text-right">Action</span>
          </div>
          <ul className="divide-y">
            {employees.data.items.map((employee) => (
              <EmployeeRow key={employee.id} employee={employee} isHead={employee.id === headId} />
            ))}
          </ul>
          <Pagination meta={employees.data.meta} onPageChange={setPage} isFetching={employees.isFetching} />
        </div>
      ) : null}
    </section>
  )
}

// The job positions of the department.
function DesignationsSection({ department }) {
  const designations = useListDesignationsQuery({ departmentId: department.id, status: 'active', limit: 100, sort: 'name' })
  if (!designations.data) {
    return null
  }
  const names = designations.data.items.map((designation) => designation.name)
  return (
    <section className="border-b p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-[13px] text-muted-foreground">Designations</h3>
        <Link to={'/designations?departmentId=' + department.id} className="text-[13px] text-accent underline-offset-4 hover:underline">
          View designations
        </Link>
      </div>
      <p className="mt-2 text-sm">{names.length > 0 ? names.join(', ') : 'No active designations yet'}</p>
    </section>
  )
}

//   onBack  phones and tablets: back to the list of departments
export function DepartmentDetails({ department, canManage, onBack, onEdit, onSetHead, onStatus, onDelete }) {
  const { can } = useSession()
  return (
    <div>
      {/* Back button for small screens only. */}
      <Button variant="ghost" size="sm" className="mb-2 -ml-2 text-muted-foreground lg:hidden" onClick={onBack}>
        <ArrowLeftIcon aria-hidden="true" />
        All departments
      </Button>
      <Card>
        <div className="flex flex-col gap-4 border-b p-5 xl:flex-row xl:items-start xl:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold">{department.name}</h2>
              <ActiveBadge isActive={department.isActive} />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{department.description || 'No description'}</p>
          </div>
          {/* Management buttons for users with permission. */}
          {canManage ? (
            <div className="-ml-2 flex shrink-0 flex-wrap gap-1 xl:ml-0">
              <Button variant="row" size="sm" onClick={onEdit}>
                <PencilIcon aria-hidden="true" />
                Edit
              </Button>
              <Button variant="row" size="sm" onClick={onStatus}>
                <PowerIcon aria-hidden="true" />
                {department.isActive ? 'Deactivate' : 'Activate'}
              </Button>
              <Button variant="row-danger" size="sm" onClick={onDelete}>
                <Trash2Icon aria-hidden="true" />
                Delete
              </Button>
            </div>
          ) : null}
        </div>
        {/* Shows each block only if the user has permission to view it. */}
        <HeadSection department={department} canManage={canManage} onSetHead={onSetHead} />
        {can('designations:view') ? <DesignationsSection department={department} /> : null}
        {can('employees:view') ? <EmployeesSection department={department} /> : null}
      </Card>
    </div>
  )
}
