import { ChevronRightIcon, PlusIcon, SlidersHorizontalIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { ExportButtons } from '@/components/ExportButtons'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/ListToolbar'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { EmploymentStatusBadge } from '@/components/StatusBadges'
import { UserAvatar } from '@/components/UserAvatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useSession } from '@/features/auth/useSession'
import { useListDepartmentsQuery } from '@/features/departments/departmentsApi'
import { useListDesignationsQuery } from '@/features/designations/designationsApi'
import { useListParams } from '@/hooks/useListParams'
import { STATUS_CHOICE_LABELS, EMPLOYMENT_TYPE_LABELS, designationLabel, formatDate, fullName, labelFor } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useListEmployeesQuery } from './employeesApi'
import { TeamDirectory } from './TeamDirectory'

const DEFAULTS = { search: '', employmentStatus: '', employmentType: '', departmentId: '', designationId: '', sort: 'employeeCode' }

const SORT_OPTIONS = [
  { value: 'employeeCode', label: 'Sort: Employee ID' },
  { value: 'firstName', label: 'Sort: First name' },
  { value: 'lastName', label: 'Sort: Last name' },
  { value: '-joiningDate', label: 'Sort: Newest joiners' },
  { value: 'joiningDate', label: 'Sort: Earliest joiners' },
]

// The columns of one row on large screens; the headings above the list use them too.
const ROW_COLUMNS = 'lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_minmax(0,3fr)_7rem_4rem] lg:gap-6'

// One employee; the whole row opens their record.
function EmployeeRow({ employee }) {
  const account = employee.account
  let department = 'No department'
  if (employee.department) {
    department = employee.department.name
  } else if (employee.designation && employee.designation.isCompanyLevel) {
    department = 'Company level'
  }
  const designation = employee.designation ? employee.designation.name : 'No designation'

  // Most people have the Employee login role, so only another role is shown.
  let roleName = ''
  if (account && account.role && account.role.key !== 'employee') {
    roleName = account.role.name
  }

  return (
    <li>
      <Link
        to={'/employees/' + employee.id}
        className={cn(
          ROW_COLUMNS,
          'flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset sm:px-5 lg:grid',
        )}
      >
        <span className="flex min-w-0 flex-1 items-center gap-3">
          <UserAvatar
            person={employee}
            photoPath={'/employees/' + employee.id + '/photo'}
            photoVersion={account ? account.photoUpdatedAt : null}
            className="size-9"
          />
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-x-2 text-sm font-medium">
              {fullName(employee)}
              {roleName ? <Badge variant="outline">{roleName}</Badge> : null}
            </span>
            <span className="block truncate text-[13px] text-muted-foreground">{'#' + employee.employeeCode + ' · ' + employee.email}</span>
            {/* Phones and tablets: the position, under the name. */}
            <span className="block truncate text-[13px] text-muted-foreground lg:hidden">{designation + ' · ' + department}</span>
          </span>
        </span>
        <span className="hidden min-w-0 text-sm lg:block">
          <span className="block truncate">{designation}</span>
          <span className="block truncate text-[13px] text-muted-foreground">{department}</span>
        </span>
        <span className="hidden min-w-0 text-sm lg:block">
          <span className="block">{labelFor(EMPLOYMENT_TYPE_LABELS, employee.employmentType)}</span>
          <span className="block text-[13px] text-muted-foreground">Joined {formatDate(employee.joiningDate)}</span>
        </span>
        {/* currentStatus shows "On leave" automatically during approved leave. */}
        <span className="shrink-0">
          <EmploymentStatusBadge status={employee.currentStatus} />
        </span>
        <ChevronRightIcon className="size-4 shrink-0 justify-self-end text-muted-foreground" aria-hidden="true" />
      </Link>
    </li>
  )
}

// The /employees page: "My Team" for a Department Head (data scope "department"),
// otherwise Employee Records (HR and Super Admin).
export default function EmployeesPage() {
  const { scope } = useSession()
  if (scope === 'department') {
    return <TeamDirectory />
  }
  return <EmployeeRecords />
}

// ---- Employee Records (HR and Super Admin) ----
function EmployeeRecords() {
  const { can, scope } = useSession()
  const { params, setParam, clear, setSearchParams } = useListParams(DEFAULTS)
  // Used as the search box key: "Clear filters" adds 1, which gives a fresh, empty box.
  const [searchResetCount, setSearchResetCount] = useState(0)
  // The employment type and designation filters are behind "More filters".
  const [showMore, setShowMore] = useState(params.employmentType !== '' || params.designationId !== '')
  const employees = useListEmployeesQuery({ ...params, limit: 10 })
  // The Department filter is shown only to users who may see departments.
  const canViewDepartments = can('departments:view')
  const departments = useListDepartmentsQuery({ limit: 100, sort: 'name' }, { skip: !canViewDepartments })
  // The Designation filter, the same way: only for users who may see designations.
  const canViewDesignations = can('designations:view')
  const designations = useListDesignationsQuery({ limit: 100, sort: 'name' }, { skip: !canViewDesignations })

  const filtered = Boolean(params.search || params.employmentStatus || params.employmentType || params.departmentId || params.designationId)

  // Choices for the Department filter: "All departments", then every department.
  const departmentOptions = [{ value: '', label: 'All departments' }]
  if (departments.data) {
    for (const department of departments.data.items) {
      departmentOptions.push({ value: department.id, label: department.name })
    }
  }

  // Choices for the Designation filter: "All designations", then every designation
  // as "Department — Designation" (the same name can exist in several departments).
  const designationOptions = [{ value: '', label: 'All designations' }]
  if (designations.data) {
    for (const designation of designations.data.items) {
      // With a department chosen: only the designations of that department.
      const departmentId = designation.department ? designation.department.id : ''
      if (params.departmentId === '' || params.departmentId === departmentId) {
        designationOptions.push({ value: designation.id, label: designationLabel(designation.department, designation) })
      }
    }
  }

  // Another department: the chosen designation no longer fits, so it is cleared too.
  function chooseDepartment(departmentId) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.delete('page')
        next.delete('designationId')
        next.delete('departmentId')
        if (departmentId !== '') {
          next.set('departmentId', departmentId)
        }
        return next
      },
      { replace: true },
    )
  }

  function clearFilters() {
    clear(['search', 'employmentStatus', 'employmentType', 'departmentId', 'designationId'])
    setSearchResetCount((count) => count + 1)
  }

  return (
    <>
      <PageHeader
        title="Employee Records"
        description="Find an employee, then open their record."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {/* Employee Directory export: HR and Super Admin only (the backend refuses everyone else). */}
            {scope === 'all' ? <ExportButtons path="/employees/export" params={params} fileName="employee-directory" /> : null}
            {can('employees:create') ? (
              <Button asChild>
                <Link to="/employees/new">
                  <PlusIcon aria-hidden="true" />
                  New employee
                </Link>
              </Button>
            ) : null}
          </div>
        }
      />
      <Card>
        <ListToolbar onClear={clearFilters} showClear={filtered}>
          <SearchBox key={searchResetCount} value={params.search} onChange={(value) => setParam('search', value)} placeholder="Search ID, name or email" label="Search employees" />
          {canViewDepartments ? (
            <FilterSelect id="filter-department" label="Department" value={params.departmentId} onChange={chooseDepartment} options={departmentOptions} />
          ) : null}
          <FilterSelect
            id="filter-employment"
            label="Employment status"
            value={params.employmentStatus}
            onChange={(value) => setParam('employmentStatus', value)}
            options={[{ value: '', label: 'Any job status' }, ...Object.entries(STATUS_CHOICE_LABELS).map(([value, label]) => ({ value, label }))]}
          />
          <Button variant="ghost" aria-expanded={showMore} onClick={() => setShowMore(!showMore)}>
            <SlidersHorizontalIcon aria-hidden="true" />
            {showMore ? 'Fewer filters' : 'More filters'}
          </Button>
          {showMore ? (
            <FilterSelect
              id="filter-type"
              label="Employment type"
              value={params.employmentType}
              onChange={(value) => setParam('employmentType', value)}
              options={[{ value: '', label: 'All types' }, ...Object.entries(EMPLOYMENT_TYPE_LABELS).map(([value, label]) => ({ value, label }))]}
            />
          ) : null}
          {showMore && canViewDesignations ? (
            <FilterSelect
              id="filter-designation"
              label="Designation"
              value={params.designationId}
              onChange={(value) => setParam('designationId', value)}
              options={designationOptions}
            />
          ) : null}
          <FilterSelect id="sort" label="Sort order" value={params.sort} onChange={(value) => setParam('sort', value)} options={SORT_OPTIONS} className="sm:ml-auto" />
        </ListToolbar>

        {employees.isLoading ? <LoadingRows /> : null}
        {employees.isError ? <ErrorState error={employees.error} onRetry={employees.refetch} /> : null}
        {employees.data && employees.data.items.length === 0 ? (
          filtered ? (
            <EmptyState filtered title="No matching employees" text="Try a different search or clear the filters." />
          ) : (
            <EmptyState
              title="No employees yet"
              text={can('employees:create') ? 'Create the first employee record and its login account.' : 'Employee records will appear here.'}
              action={
                can('employees:create') ? (
                  <Button asChild size="sm">
                    <Link to="/employees/new">New employee</Link>
                  </Button>
                ) : null
              }
            />
          )
        ) : null}
        {employees.data && employees.data.items.length > 0 ? (
          <div aria-busy={employees.isFetching}>
            <div className={cn(ROW_COLUMNS, 'hidden border-b bg-muted px-5 py-2.5 text-xs font-bold tracking-[0.06em] text-foreground uppercase lg:grid')} aria-hidden="true">
              <span>Employee</span>
              <span>Position</span>
              <span>Employment</span>
              <span>Job status</span>
              <span className="text-right">Action</span>
            </div>
            <ul className={employees.isFetching ? 'divide-y opacity-60' : 'divide-y'}>
              {employees.data.items.map((employee) => (
                <EmployeeRow key={employee.id} employee={employee} />
              ))}
            </ul>
            <Pagination meta={employees.data.meta} onPageChange={(page) => setParam('page', page)} isFetching={employees.isFetching} />
          </div>
        ) : null}
      </Card>
    </>
  )
}
