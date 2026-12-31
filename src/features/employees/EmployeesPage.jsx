// Main purpose: Manages the Employee Records page for HR and Super Admin.
// Handles employee list, search, filters, sorting, export and profile navigation.

import { ChevronRightIcon, PlusIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'

// Common UI components: Export, Search, Filter, Header, Pagination ও States।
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

// Logged-in user-এর role, permission ও data scope check করে।
import { useSession } from '@/features/auth/useSession'

// Department filter-এর data আনার API hook।
import { useListDepartmentsQuery } from '@/features/departments/departmentsApi'

// URL search params দিয়ে search, filter, sorting ও pagination manage করে।
import { useListParams } from '@/hooks/useListParams'

// Employee data-এর নাম, status, date ও label format করার helpers।
import {
  STATUS_CHOICE_LABELS,
  EMPLOYMENT_TYPE_LABELS,
  formatDate,
  fullName,
  labelFor,
} from '@/lib/format'

// প্রয়োজন অনুযায়ী CSS class যোগ বা বাদ দেওয়ার utility।
import { cn } from '@/lib/utils'

// Backend থেকে employee list আনার API query hook।
import { useListEmployeesQuery } from './employeesApi'

// Page load হওয়ার সময় search ও filter-এর default values। Filter order: Search → Department → Employment Status → Employment Type।
const DEFAULTS = {
  search: '',
  employmentStatus: '',
  employmentType: '',
  departmentId: '',
}


// Responsive screen size অনুযায়ী employee card grid-এর layout।
const CARD_GRID =
  'grid grid-cols-1 gap-4 bg-muted/50 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3 2xl:grid-cols-4'

// একজন employee-এর information card-এ দেখায়।***********************************************
function EmployeeCard({ employee }) {
  // Employee-এর login account information নেয়।
  const account = employee.account

  // Department না থাকলে appropriate label দেখায়।
  let department = 'No department'
  if (employee.department) {
    department = employee.department.name
  } else if (employee.designation && employee.designation.isCompanyLevel) {
    department = 'Company level'
  }

  // Employee-এর designation name নেয়।
  const designation = employee.designation
    ? employee.designation.name
    : 'No designation'

  // Employee default role, তাই অন্য role থাকলেই badge দেখায়।
  let roleName = ''
  if (account && account.role && account.role.key !== 'employee') {
    roleName = account.role.name
  }

  return (
    <li className="min-w-0">
      {/* Card click করলে employee-এর individual details page open হয়। *********************************/}
      <Link
        to={'/employees/' + employee.id}
        className="group flex h-full flex-col rounded-xl border border-border/90 bg-card shadow-(--shadow-card) transition-all hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <span className="flex items-start gap-3 p-4 pb-3">
          {/* Employee-এর photo ও basic identity information দেখায়। */}
          <UserAvatar
            person={employee}
            photoPath={'/employees/' + employee.id + '/photo'}
            photoVersion={account ? account.photoUpdatedAt : null}
            className="size-12 text-sm"
          />

          <span className="min-w-0 flex-1">
            {/* Employee-এর full name ও Employee ID দেখায়। */}
            <span className="block truncate text-sm font-semibold">
              {fullName(employee)}
            </span>
            <span className="block truncate text-[13px] text-muted-foreground">
              {'#' + employee.employeeCode}
            </span>

            {/* Employee role default হলে badge দেখায় না। */}
            {roleName ? (
              <Badge variant="outline" className="mt-1.5">
                {roleName}
              </Badge>
            ) : null}
          </span>

          {/* Employee-এর current employment status দেখায়। */}
          <span className="shrink-0">
            <EmploymentStatusBadge status={employee.currentStatus} />
          </span>
        </span>

        {/* Employee-এর designation, department ও email দেখায়। */}
        <span className="block min-w-0 flex-1 space-y-0.5 px-4 pb-3 text-sm">
          <span className="block truncate font-medium">{designation}</span>
          <span className="block truncate text-[13px] text-muted-foreground">
            {department}
          </span>
          <span className="block truncate text-[13px] text-muted-foreground">
            {employee.email}
          </span>
        </span>

        {/* Employment type ও joining date দেখায়। */}
        <span className="flex items-center gap-2 border-t border-border/80 px-4 py-2.5 text-[13px] text-muted-foreground">
          <span className="min-w-0 flex-1 truncate">
            {labelFor(EMPLOYMENT_TYPE_LABELS, employee.employmentType) +
              ' · Joined ' +
              formatDate(employee.joiningDate)}
          </span>
          <ChevronRightIcon
            className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </Link>
    </li>
  )
}

// Employee Records page-এর main entry component।
export default function EmployeesPage() {
  return <EmployeeRecords />
}

// Employee list, API data, search, filters ও permissions manage করে।
function EmployeeRecords() {
  // Logged-in user-এর permissions ও data scope নেয়।
  const { can, scope } = useSession()

  // URL থেকে search, filter ও pagination values নেয় এবং update করে।
  const { params, setParam, clear, setSearchParams } = useListParams(DEFAULTS)

  // Clear filters-এর পরে SearchBox reset করার জন্য counter।
  const [searchResetCount, setSearchResetCount] = useState(0)

  // Current search ও filter params দিয়ে employee list API call করে।
  // একবারে সর্বোচ্চ 12টি employee load করে।
  const employees = useListEmployeesQuery({ ...params, limit: 12 })

  // Department দেখার permission আছে কি না check করে।
  const canViewDepartments = can('departments:view')

  // Permission না থাকলে Department API call skip করে।
  const departments = useListDepartmentsQuery(
    { limit: 100, sort: 'name' },
    { skip: !canViewDepartments },
  )

  // Search অথবা যেকোনো filter active আছে কি না check করে।
  const filtered = Boolean(
    params.search ||
      params.employmentStatus ||
      params.employmentType ||
      params.departmentId,
  )

  // Department dropdown-এর options তৈরি করে।
  const departmentOptions = [{ value: '', label: 'All departments' }]

  if (departments.data) {
    for (const department of departments.data.items) {
      departmentOptions.push({
        value: department.id,
        label: department.name,
      })
    }
  }

  // Department change হলে আগের page selection clear করে।
  function chooseDepartment(departmentId) {
    setSearchParams(
      (current) => {
        // Current URL params-এর একটি copy নেয়।
        const next = new URLSearchParams(current)

        // আগের page ও department values remove করে।
        next.delete('page')
        next.delete('departmentId')

        // নতুন Department select করা হলে URL-এ সেট করে।
        if (departmentId !== '') {
          next.set('departmentId', departmentId)
        }

        return next
      },
      { replace: true },
    )
  }

  // সব active filters clear করে SearchBox-ও reset করে।
  function clearFilters() {
    clear([
      'search',
      'employmentStatus',
      'employmentType',
      'departmentId',
    ])

    // Counter update হলে SearchBox নতুন করে render হয়।
    setSearchResetCount((count) => count + 1)
  }

  return (
    <>
      {/* Employee Records page title ও action buttons দেখায়। */}
      <PageHeader
        title="Employee Records"
        description="Find an employee, then open their record."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {/* Data scope all হলে Employee Directory export করতে পারে। */}
            {scope === 'all' ? (
              <ExportButtons
                path="/employees/export"
                params={params}
                fileName="employee-directory"
              />
            ) : null}

            {/* Employee create permission থাকলেই New employee button দেখায়। */}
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
        {/* Search, filter ও sorting controls-এর toolbar। */}
        <ListToolbar onClear={clearFilters} showClear={filtered}>
          {/* Employee ID, name বা email দিয়ে search করে। */}
          <SearchBox
            key={searchResetCount}
            value={params.search}
            onChange={(value) => setParam('search', value)}
            placeholder="Search ID, name or email"
            label="Search employees"
          />

          {/* Department দেখার permission থাকলেই filter দেখায়। */}
          {canViewDepartments ? (
            <FilterSelect
              id="filter-department"
              label="Department"
              value={params.departmentId}
              onChange={chooseDepartment}
              options={departmentOptions}
            />
          ) : null}

          {/* Employment status অনুযায়ী employee filter করে। */}
          <FilterSelect
            id="filter-employment"
            label="Employment status"
            value={params.employmentStatus}
            onChange={(value) => setParam('employmentStatus', value)}
            options={[
              { value: '', label: 'Any job status' },
              ...Object.entries(STATUS_CHOICE_LABELS).map(([value, label]) => ({
                value,
                label,
              })),
            ]}
          />

          {/* Employment type filter সবসময় দেখাবে (More/Fewer toggle বাদ দিয়েছে)। */}
          <FilterSelect
            id="filter-type"
            label="Employment type"
            value={params.employmentType}
            onChange={(value) => setParam('employmentType', value)}
            options={[
              { value: '', label: 'All types' },
              ...Object.entries(EMPLOYMENT_TYPE_LABELS).map(
                ([value, label]) => ({ value, label }),
              ),
            ]}
          />
        </ListToolbar>

        {/* API data load হওয়ার সময় loading cards দেখায়। */}
        {employees.isLoading ? <LoadingCards /> : null}

        {/* API error হলে retry option সহ error state দেখায়। */}
        {employees.isError ? (
          <ErrorState error={employees.error} onRetry={employees.refetch} />
        ) : null}

        {/* API response-এ employee না থাকলে empty state দেখায়। */}
        {employees.data && employees.data.items.length === 0 ? (
          filtered ? (
            // Search বা filter-এর কারণে result না পেলে এই message দেখায়।
            <EmptyState
              filtered
              title="No matching employees"
              text="Try a different search or clear the filters."
            />
          ) : (
            // Database-এ employee না থাকলে এই message দেখায়।
            <EmptyState
              title="No employees yet"
              text={
                can('employees:create')
                  ? 'Create the first employee record and its login account.'
                  : 'Employee records will appear here.'
              }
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

        {/* Employee data থাকলে card grid ও pagination দেখায়। */}
        {employees.data && employees.data.items.length > 0 ? (
          <div aria-busy={employees.isFetching}>
            <ul
              className={cn(
                CARD_GRID,
                'border-t border-border/80',
                // নতুন API request চলার সময় card একটু faded দেখায়।
                employees.isFetching && 'opacity-60',
              )}
            >
              {/* API থেকে পাওয়া প্রতিটি employee-এর জন্য একটি card তৈরি করে। */}
              {employees.data.items.map((employee) => (
                <EmployeeCard key={employee.id} employee={employee} />
              ))}
            </ul>

            {/* API response-এর pagination data অনুযায়ী page change করে। */}
            <Pagination
              meta={employees.data.meta}
              onPageChange={(page) => setParam('page', page)}
              isFetching={employees.isFetching}
            />
          </div>
        ) : null}
      </Card>
    </>
  )
}
