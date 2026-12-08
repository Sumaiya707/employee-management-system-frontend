import { ChevronRightIcon, PlusIcon } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ExportButtons } from '@/components/ExportButtons'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/ListToolbar'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { EmploymentStatusBadge } from '@/components/StatusBadges'
import { UserAvatar } from '@/components/UserAvatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableCellNote, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useSession } from '@/features/auth/useSession'
import { useListDepartmentsQuery } from '@/features/departments/departmentsApi'
import { useListDesignationsQuery } from '@/features/designations/designationsApi'
import { useListParams } from '@/hooks/useListParams'
import { STATUS_CHOICE_LABELS, EMPLOYMENT_TYPE_LABELS, designationLabel, formatDate, fullName, labelFor } from '@/lib/format'
import { useListEmployeesQuery } from './employeesApi'

const DEFAULTS = { search: '', employmentStatus: '', employmentType: '', departmentId: '', designationId: '', sort: 'employeeCode' }

const SORT_OPTIONS = [
  { value: 'employeeCode', label: 'Sort: Employee ID' },
  { value: 'firstName', label: 'Sort: First name' },
  { value: 'lastName', label: 'Sort: Last name' },
  { value: '-joiningDate', label: 'Sort: Newest joiners' },
  { value: 'joiningDate', label: 'Sort: Earliest joiners' },
]

export default function EmployeesPage() {
  const { can, scope } = useSession()
  const navigate = useNavigate()
  const { params, setParam, clear } = useListParams(DEFAULTS)
  // Used as the search box key: "Clear filters" adds 1, which gives a fresh, empty box.
  const [searchResetCount, setSearchResetCount] = useState(0)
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
      designationOptions.push({ value: designation.id, label: designationLabel(designation.department, designation) })
    }
  }

  function clearFilters() {
    clear(['search', 'employmentStatus', 'employmentType', 'departmentId', 'designationId'])
    setSearchResetCount((count) => count + 1)
  }

  return (
    <>
      <PageHeader
        title="Employee Records"
        description="Employee records and their linked login accounts."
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
          <FilterSelect
            id="filter-employment"
            label="Employment status"
            value={params.employmentStatus}
            onChange={(value) => setParam('employmentStatus', value)}
            options={[{ value: '', label: 'Any job status' }, ...Object.entries(STATUS_CHOICE_LABELS).map(([value, label]) => ({ value, label }))]}
          />
          <FilterSelect
            id="filter-type"
            label="Employment type"
            value={params.employmentType}
            onChange={(value) => setParam('employmentType', value)}
            options={[{ value: '', label: 'All types' }, ...Object.entries(EMPLOYMENT_TYPE_LABELS).map(([value, label]) => ({ value, label }))]}
          />
          {canViewDepartments ? (
            <FilterSelect
              id="filter-department"
              label="Department"
              value={params.departmentId}
              onChange={(value) => setParam('departmentId', value)}
              options={departmentOptions}
            />
          ) : null}
          {canViewDesignations ? (
            <FilterSelect
              id="filter-designation"
              label="Designation"
              value={params.designationId}
              onChange={(value) => setParam('designationId', value)}
              options={designationOptions}
            />
          ) : null}
          {/* Phones: Sort takes the whole last row. */}
          <FilterSelect id="sort" label="Sort order" value={params.sort} onChange={(value) => setParam('sort', value)} options={SORT_OPTIONS} className="col-span-2 sm:ml-auto" />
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
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  {/* Phones: the ID shows under the name instead. */}
                  <TableHead className="hidden sm:table-cell">Employee ID</TableHead>
                  <TableHead>Name</TableHead>
                  {/* Below 1024px these columns move under the name (TableCellNote). */}
                  <TableHead className="hidden lg:table-cell">Department</TableHead>
                  <TableHead className="hidden lg:table-cell">Designation</TableHead>
                  <TableHead className="hidden lg:table-cell">Role</TableHead>
                  <TableHead className="hidden lg:table-cell">Type</TableHead>
                  <TableHead>Job status</TableHead>
                  <TableHead className="hidden lg:table-cell">Joined</TableHead>
                  <TableHead>
                    <span className="sr-only">Open</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className={employees.isFetching ? 'opacity-60' : undefined}>
                {employees.data.items.map((employee) => (
                  <TableRow key={employee.id} className="cursor-pointer" onClick={() => navigate('/employees/' + employee.id)}>
                    <TableCell className="hidden sm:table-cell font-medium tabular-nums">#{employee.employeeCode}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          person={employee}
                          photoPath={'/employees/' + employee.id + '/photo'}
                          photoVersion={employee.account ? employee.account.photoUpdatedAt : null}
                        />
                        <div className="min-w-0">
                          <Link
                            to={'/employees/' + employee.id}
                            onClick={(event) => event.stopPropagation()}
                            className="font-medium hover:underline focus-visible:underline focus-visible:outline-none"
                          >
                            {fullName(employee)}
                          </Link>
                          <p className="text-xs text-muted-foreground">{employee.email}</p>
                          {/* Phones and tablets: department and designation, role, type, joined. */}
                          <TableCellNote>
                            <span className="sm:hidden">{'#' + employee.employeeCode + ' · '}</span>
                            {employee.designation ? designationLabel(employee.department, employee.designation) : employee.department ? employee.department.name : '—'}
                            {' · ' + (employee.account && employee.account.role ? employee.account.role.name : '—')}
                            {' · ' + labelFor(EMPLOYMENT_TYPE_LABELS, employee.employmentType)}
                            {' · Joined ' + formatDate(employee.joiningDate)}
                          </TableCellNote>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-muted-foreground">{employee.department ? employee.department.name : '—'}</TableCell>
                    {/* The position as "Department — Designation" ("—" for an older record without one). */}
                    <TableCell className="hidden lg:table-cell">{employee.designation ? designationLabel(employee.department, employee.designation) : '—'}</TableCell>
                    {/* The login role of the linked account: Employee or HR. */}
                    <TableCell className="hidden lg:table-cell text-muted-foreground">{employee.account && employee.account.role ? employee.account.role.name : '—'}</TableCell>
                    <TableCell className="hidden lg:table-cell text-muted-foreground">{labelFor(EMPLOYMENT_TYPE_LABELS, employee.employmentType)}</TableCell>
                    <TableCell>
                      {/* currentStatus shows "On leave" automatically during approved leave. */}
                      <EmploymentStatusBadge status={employee.currentStatus} />
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-muted-foreground">{formatDate(employee.joiningDate)}</TableCell>
                    <TableCell className="text-right">
                      <ChevronRightIcon className="ml-auto size-4 text-muted-foreground" aria-hidden="true" />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination meta={employees.data.meta} onPageChange={(page) => setParam('page', page)} isFetching={employees.isFetching} />
          </div>
        ) : null}
      </Card>
    </>
  )
}
