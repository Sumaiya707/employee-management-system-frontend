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
import { EmptyState, ErrorState, LoadingCards } from '@/components/QueryState'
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
import { cn } from '@/lib/utils'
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
function MemberCard({ member, day, onOpen }) {
  return (
    <li className="min-w-0">
      <button
        type="button"
        onClick={onOpen}
        className="group flex h-full w-full flex-col rounded-xl border border-border/90 bg-card text-left shadow-(--shadow-card) transition-all hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <span className="flex w-full items-start gap-3 p-4 pb-3">
          {/* Initials only: team members' photos are private. */}
          <UserAvatar person={member} className="size-12 text-sm" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{fullName(member)}</span>
            <span className="block truncate text-[13px] text-muted-foreground">{'#' + member.employeeCode}</span>
          </span>
          <span className="shrink-0">{day ? <DayStatusBadge status={day.status} /> : null}</span>
        </span>
        <span className="block w-full min-w-0 flex-1 space-y-0.5 px-4 pb-3 text-sm">
          <span className="block truncate font-medium">{member.designation ? member.designation.name : 'No designation'}</span>
          <span className="block truncate text-[13px] text-muted-foreground">{member.email}</span>
        </span>
        <span className="flex w-full items-center gap-2 border-t border-border/80 px-4 py-2.5 text-[13px] text-muted-foreground">
          <span className="min-w-0 flex-1 truncate">View details</span>
          <ChevronRightIcon className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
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

  const team = useListEmployeesQuery({ search: params.search, sort: params.sort, page: params.page, limit: 12 })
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

        {team.isLoading ? <LoadingCards /> : null}
        {team.isError ? <ErrorState error={team.error} onRetry={team.refetch} /> : null}
        {team.data && team.data.items.length === 0 && filtered ? (
          <EmptyState filtered title="No matching team members" text="Try a different search or clear it." />
        ) : null}
        {team.data && team.data.items.length === 0 && !filtered ? (
          <EmptyState title="No team members" text="Your team appears here when you lead a department that has active employees." />
        ) : null}
        {team.data && team.data.items.length > 0 ? (
          <div aria-busy={team.isFetching}>
            <ul className={cn('grid grid-cols-1 gap-4 border-t border-border/80 bg-muted/50 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3 2xl:grid-cols-4', team.isFetching && 'opacity-60')}>
              {team.data.items.map((member) => (
                <MemberCard key={member.id} member={member} day={findDay(member)} onOpen={() => setOpenMember(member)} />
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
