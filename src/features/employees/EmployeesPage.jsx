import { ChevronRightIcon, PlusIcon, SlidersHorizontalIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { ExportButtons } from '@/components/ExportButtons'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/ListToolbar'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingCards } from '@/components/QueryState'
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

// The card grid: one column on phones, up to four on wide screens.
const CARD_GRID = 'grid grid-cols-1 gap-4 bg-muted/50 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3 2xl:grid-cols-4'

// One employee as a card; the whole card opens their record.
function EmployeeCard({ employee }) {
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
    <li className="min-w-0">
      <Link
        to={'/employees/' + employee.id}
        className="group flex h-full flex-col rounded-xl border border-border/90 bg-card shadow-(--shadow-card) transition-all hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <span className="flex items-start gap-3 p-4 pb-3">
          <UserAvatar
            person={employee}
            photoPath={'/employees/' + employee.id + '/photo'}
            photoVersion={account ? account.photoUpdatedAt : null}
            className="size-12 text-sm"
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{fullName(employee)}</span>
            <span className="block truncate text-[13px] text-muted-foreground">{'#' + employee.employeeCode}</span>
            {roleName ? (
              <Badge variant="outline" className="mt-1.5">
                {roleName}
              </Badge>
            ) : null}
          </span>
          {/* currentStatus shows "On leave" automatically during approved leave. */}
          <span className="shrink-0">
            <EmploymentStatusBadge status={employee.currentStatus} />
          </span>
        </span>
        <span className="block min-w-0 flex-1 space-y-0.5 px-4 pb-3 text-sm">
          <span className="block truncate font-medium">{designation}</span>
          <span className="block truncate text-[13px] text-muted-foreground">{department}</span>
          <span className="block truncate text-[13px] text-muted-foreground">{employee.email}</span>
        </span>
        <span className="flex items-center gap-2 border-t border-border/80 px-4 py-2.5 text-[13px] text-muted-foreground">
          <span className="min-w-0 flex-1 truncate">
            {labelFor(EMPLOYMENT_TYPE_LABELS, employee.employmentType) + ' · Joined ' + formatDate(employee.joiningDate)}
          </span>
          <ChevronRightIcon className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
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
  const employees = useListEmployeesQuery({ ...params, limit: 12 })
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

        {employees.isLoading ? <LoadingCards /> : null}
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
            <ul className={cn(CARD_GRID, 'border-t border-border/80', employees.isFetching && 'opacity-60')}>
              {employees.data.items.map((employee) => (
                <EmployeeCard key={employee.id} employee={employee} />
              ))}
            </ul>
            <Pagination meta={employees.data.meta} onPageChange={(page) => setParam('page', page)} isFetching={employees.isFetching} />
          </div>
        ) : null}
      </Card>
    </>
  )
}
