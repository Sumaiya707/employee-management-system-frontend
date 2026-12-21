// My Team: the directory of a Department Head's department.
//
// The backend sends only the head's TEAM: the active Employee-role members of the
// department they head. HR staff, other Department Heads, people without a login
// account and the head are not included. Each row is SHORT: id, employeeCode,
// name, email, designation and employmentStatus. A member's full record
// (/employees/:id) is private (404 for a head), so a row opens a small dialog.
import { ChevronRightIcon } from 'lucide-react'
import { useState } from 'react'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/ListToolbar'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { DayStatusBadge } from '@/components/StatusBadges'
import { UserAvatar } from '@/components/UserAvatar'
import { Alert } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { useGetDailyStatusQuery } from '@/features/attendance/attendanceApi'
import { useSession } from '@/features/auth/useSession'
import { useGetDepartmentQuery } from '@/features/departments/departmentsApi'
import { useOwnEmployee } from '@/features/profile/useOwnEmployee'
import { useListParams } from '@/hooks/useListParams'
import { fullName } from '@/lib/format'
import { useListEmployeesQuery } from './employeesApi'
import { TeamMemberDialog } from './TeamMemberDialog'

const DEFAULTS = { search: '', sort: 'employeeCode' }

// The backend lets a Department Head sort only by fields they can see.
const SORT_OPTIONS = [
  { value: 'employeeCode', label: 'Sort: Employee ID' },
  { value: 'firstName', label: 'Sort: First name' },
  { value: 'lastName', label: 'Sort: Last name' },
]

//   day  the member's attendance today, or undefined while it is not known
function MemberRow({ member, day, onOpen }) {
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset sm:px-5"
      >
        {/* Initials only: team members' photos are private. */}
        <UserAvatar person={member} className="size-9" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{fullName(member)}</span>
          <span className="block truncate text-[13px] text-muted-foreground">
            {(member.designation ? member.designation.name : 'No designation') + ' · #' + member.employeeCode}
          </span>
        </span>
        <span className="hidden w-64 truncate text-[13px] text-muted-foreground lg:block">{member.email}</span>
        <span className="flex shrink-0 justify-end sm:w-40">{day ? <DayStatusBadge status={day.status} /> : null}</span>
        <span className="flex w-12 shrink-0 justify-end">
          <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </span>
      </button>
    </li>
  )
}

export function TeamDirectory() {
  const { can } = useSession()
  const own = useOwnEmployee()
  const { params, setParam, clear } = useListParams(DEFAULTS)
  // Used as the search box key: "Clear filters" adds 1, which gives a fresh, empty box.
  const [searchResetCount, setSearchResetCount] = useState(0)
  const [openMember, setOpenMember] = useState(null)

  const team = useListEmployeesQuery({ search: params.search, sort: params.sort, page: params.page, limit: 15 })
  // Today's attendance of the team (up to 100 people).
  const daily = useGetDailyStatusQuery({ limit: 100 }, { skip: !can('attendance:view') })
  const filtered = Boolean(params.search)

  // The head's own department, to show its name and check that they still lead it.
  let departmentId = null
  if (own.employee && own.employee.department) {
    departmentId = own.employee.department.id
  }
  const department = useGetDepartmentQuery(departmentId, { skip: departmentId === null || !can('departments:view') })

  let isHead = false
  if (department.data && department.data.head && department.data.head.id === own.employee.id) {
    isHead = true
  }
  // Known for sure: this person leads no department.
  let leadsNothing = false
  if (own.known && own.employee && departmentId === null) {
    leadsNothing = true
  }
  if (department.data && !isHead) {
    leadsNothing = true
  }

  let description = 'The employees of the department you lead.'
  if (isHead) {
    description = 'You lead the ' + department.data.name + ' department.'
  }

  // The daily status row of one team member.
  function findDay(member) {
    if (!daily.data) {
      return undefined
    }
    return daily.data.items.find((row) => row.employee.id === member.id)
  }

  function clearFilters() {
    clear(['search'])
    setSearchResetCount((count) => count + 1)
  }

  return (
    <>
      <PageHeader title="My Team" description={description} />

      {leadsNothing ? (
        <Alert variant="warning" className="mb-6">
          You are not assigned as the head of a department yet. HR or the Super Admin can assign you on the Departments page.
        </Alert>
      ) : null}

      <Card>
        <ListToolbar onClear={clearFilters} showClear={filtered}>
          <SearchBox key={searchResetCount} value={params.search} onChange={(value) => setParam('search', value)} placeholder="Search ID, name or email" label="Search your team" />
          <FilterSelect id="team-sort" label="Sort order" value={params.sort} onChange={(value) => setParam('sort', value)} options={SORT_OPTIONS} className="sm:ml-auto" />
        </ListToolbar>

        {team.isLoading ? <LoadingRows /> : null}
        {team.isError ? <ErrorState error={team.error} onRetry={team.refetch} /> : null}
        {team.data && team.data.items.length === 0 && filtered ? (
          <EmptyState filtered title="No matching team members" text="Try a different search or clear it." />
        ) : null}
        {team.data && team.data.items.length === 0 && !filtered ? (
          <EmptyState title="No team members" text="Your team appears here when you lead a department that has active employees." />
        ) : null}
        {team.data && team.data.items.length > 0 ? (
          <div aria-busy={team.isFetching}>
            <div className="flex items-center gap-3 border-b border-border bg-muted px-4 py-2.5 text-xs font-bold tracking-[0.06em] text-foreground uppercase sm:px-5">
              <span className="size-9 shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1">Member</span>
              <span className="hidden w-64 lg:block">Email</span>
              <span className="flex shrink-0 justify-end sm:w-40">Today</span>
              <span className="w-12 shrink-0 text-right">Action</span>
            </div>
            <ul className={team.isFetching ? 'divide-y opacity-60' : 'divide-y'}>
              {team.data.items.map((member) => (
                <MemberRow key={member.id} member={member} day={findDay(member)} onOpen={() => setOpenMember(member)} />
              ))}
            </ul>
            <Pagination meta={team.data.meta} onPageChange={(page) => setParam('page', page)} isFetching={team.isFetching} />
          </div>
        ) : null}
      </Card>
      <p className="mt-3 text-xs text-muted-foreground">
        Active employees of your department. HR staff, other Department Heads and people without a login account are not listed.
      </p>

      <TeamMemberDialog member={openMember} day={openMember ? findDay(openMember) : undefined} onOpenChange={(open) => !open && setOpenMember(null)} />
    </>
  )
}
