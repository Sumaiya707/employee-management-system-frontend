// Shifts page.
//   HR / Super Admin (organisation scope with shifts:view) see two tabs:
//     "Shifts" - the regular shifts (create, edit, activate / deactivate)
//     "Roster" - who works which shift in which date range (assign, edit, delete)
//   An Employee sees only "My Roster": their own roster entries, read-only.
//   HR / Super Admin who have their own employee record also get a "My roster" tab.
// Buttons that change something are shown only with shifts:manage; the backend
// checks every action again.
import { CalendarPlusIcon, PencilIcon, PlusIcon, PowerIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/ListToolbar'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { ActiveBadge } from '@/components/StatusBadges'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableCellNote, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { SegmentedTabs } from '@/components/ui/tabs'
import { useSession } from '@/features/auth/useSession'
import { useListEmployeesQuery } from '@/features/employees/employeesApi'
import { useOwnEmployee } from '@/features/profile/useOwnEmployee'
import { normalizeError } from '@/lib/apiError'
import { formatDate, fullName, shiftTimeText, workingDaysText } from '@/lib/format'
import { RosterFormDialog } from './RosterFormDialog'
import { ShiftFormDialog } from './ShiftFormDialog'
import { useDeleteRosterEntryMutation, useListRosterQuery, useListShiftsQuery, useSetShiftStatusMutation } from './shiftsApi'

// The "Shifts" tab: every regular shift, with its times, days and grace period.
function ShiftsSection({ canManage }) {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  // Part of a shift name; upper or lower case does not matter.
  const [search, setSearch] = useState('')
  // Used as the search box key: "Clear filters" adds 1, which gives a fresh, empty box.
  const [searchResetCount, setSearchResetCount] = useState(0)
  const shifts = useListShiftsQuery({ page: page, limit: 15, status: status, search: search })
  const [setShiftStatus, statusState] = useSetShiftStatusMutation()
  const [formState, setFormState] = useState({ open: false, shift: null })
  const [statusTarget, setStatusTarget] = useState(null)

  // Texts of the activate / deactivate confirmation dialog.
  let dialogTitle = ''
  let dialogDescription = ''
  let dialogButtonText = ''
  if (statusTarget && statusTarget.isActive) {
    dialogTitle = 'Deactivate ' + statusTarget.name + '?'
    dialogDescription = 'An inactive shift cannot be chosen for new roster entries. A shift that is assigned now or in the future cannot be deactivated.'
    dialogButtonText = 'Deactivate'
  } else if (statusTarget) {
    dialogTitle = 'Activate ' + statusTarget.name + '?'
    dialogDescription = 'The shift can be assigned in the roster again.'
    dialogButtonText = 'Activate'
  }

  async function confirmStatus() {
    try {
      const updated = await setShiftStatus({ id: statusTarget.id, isActive: !statusTarget.isActive }).unwrap()
      if (updated.isActive) {
        toast.success('Shift activated')
      } else {
        toast.success('Shift deactivated')
      }
      setStatusTarget(null)
    } catch (error) {
      toast.error('Status not changed', { description: normalizeError(error).message })
    }
  }

  const filtered = Boolean(status || search)

  function clearFilters() {
    setStatus('')
    setSearch('')
    setSearchResetCount((count) => count + 1)
    setPage(1)
  }

  return (
    <Card>
      <ListToolbar showClear={filtered} onClear={clearFilters}>
        <SearchBox
          key={searchResetCount}
          value={search}
          onChange={(value) => {
            setSearch(value)
            setPage(1)
          }}
          placeholder="Search shift name"
          label="Search shifts"
        />
        <FilterSelect
          id="shift-status"
          label="Status"
          value={status}
          onChange={(value) => {
            setStatus(value)
            setPage(1)
          }}
          options={[
            { value: '', label: 'All statuses' },
            { value: 'active', label: 'Active' },
            { value: 'inactive', label: 'Inactive' },
          ]}
        />
        {canManage ? (
          <Button className="col-span-2 sm:ml-auto" onClick={() => setFormState({ open: true, shift: null })}>
            <PlusIcon aria-hidden="true" />
            New shift
          </Button>
        ) : null}
      </ListToolbar>

      {shifts.isLoading ? <LoadingRows /> : null}
      {shifts.isError ? <ErrorState error={shifts.error} onRetry={shifts.refetch} /> : null}
      {shifts.data && shifts.data.items.length === 0 ? (
        search ? (
          <EmptyState filtered title="No matching shifts" text="Try a different search or clear the filters." />
        ) : (
          <EmptyState filtered={Boolean(status)} title="No shifts" text={canManage ? 'Add the first shift, then assign it in the roster.' : 'Shifts will appear here.'} />
        )
      ) : null}
      {shifts.data && shifts.data.items.length > 0 ? (
        <div aria-busy={shifts.isFetching}>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Shift</TableHead>
                {/* Below 1024px these columns move under the shift name. */}
                <TableHead className="hidden lg:table-cell">Time</TableHead>
                <TableHead className="hidden lg:table-cell">Working days</TableHead>
                <TableHead className="hidden lg:table-cell">Grace period</TableHead>
                <TableHead className="hidden lg:table-cell">Assigned now or later</TableHead>
                <TableHead>Status</TableHead>
                {canManage ? (
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody className={shifts.isFetching ? 'opacity-60' : undefined}>
              {shifts.data.items.map((shift) => (
                <TableRow key={shift.id}>
                  <TableCell className="font-medium">
                    {shift.name}
                    {/* Phones and tablets: time, working days, grace period and assigned. */}
                    <TableCellNote className="font-normal">
                      {shiftTimeText(shift) + ' · ' + workingDaysText(shift.workingDays) + ' · Grace ' + shift.graceMinutes + ' min · Assigned ' + shift.activeAssignmentCount}
                    </TableCellNote>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell tabular-nums">{shiftTimeText(shift)}</TableCell>
                  <TableCell className="hidden lg:table-cell text-muted-foreground">{workingDaysText(shift.workingDays)}</TableCell>
                  <TableCell className="hidden lg:table-cell tabular-nums">{shift.graceMinutes} min</TableCell>
                  <TableCell className="hidden lg:table-cell tabular-nums">{shift.activeAssignmentCount}</TableCell>
                  <TableCell>
                    <ActiveBadge isActive={shift.isActive} />
                  </TableCell>
                  {canManage ? (
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button variant="row" size="sm" onClick={() => setFormState({ open: true, shift: shift })}>
                          <PencilIcon aria-hidden="true" />
                          <span className="sr-only lg:not-sr-only">Edit</span>
                        </Button>
                        <Button variant="row" size="sm" onClick={() => setStatusTarget(shift)}>
                          <PowerIcon aria-hidden="true" />
                          <span className="sr-only lg:not-sr-only">{shift.isActive ? 'Deactivate' : 'Activate'}</span>
                        </Button>
                      </div>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination meta={shifts.data.meta} onPageChange={setPage} isFetching={shifts.isFetching} />
        </div>
      ) : null}

      <ShiftFormDialog
        open={formState.open}
        shift={formState.shift}
        onOpenChange={(open) => {
          if (!open) {
            setFormState({ open: false, shift: null })
          }
        }}
      />
      <ConfirmDialog
        open={Boolean(statusTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setStatusTarget(null)
          }
        }}
        title={dialogTitle}
        description={dialogDescription}
        confirmText={dialogButtonText}
        destructive={Boolean(statusTarget && statusTarget.isActive)}
        isWorking={statusState.isLoading}
        onConfirm={confirmStatus}
      />
    </Card>
  )
}

const PERIOD_TEXT = { future: 'Upcoming', current: 'Current', ended: 'Ended' }
const PERIOD_VARIANT = { future: 'accent', current: 'success', ended: 'neutral' }

// The "Roster" tab (organisation = true) or "My Roster" (organisation = false).
//   onlyEmployeeId  set for the "My roster" tab of HR / Super Admin: only this
//                   employee's entries are listed (their own)
//   future entries  -> Edit and Delete
//   current entries -> Edit only
//   ended entries   -> no buttons (history)
function RosterSection({ organisation, canManage, onlyEmployeeId }) {
  const [page, setPage] = useState(1)
  const [employeeId, setEmployeeId] = useState('')
  const [date, setDate] = useState('')
  // The employee filter: the chosen one, or always the own one on "My roster".
  let queryEmployeeId = employeeId
  if (onlyEmployeeId) {
    queryEmployeeId = onlyEmployeeId
  }
  const roster = useListRosterQuery({ page: page, limit: 15, employeeId: queryEmployeeId, date: date })
  // The employee filter choices (HR / Super Admin only).
  const employees = useListEmployeesQuery({ limit: 100, sort: 'employeeCode' }, { skip: !organisation })
  const [deleteEntry, deleteState] = useDeleteRosterEntryMutation()
  const [formState, setFormState] = useState({ open: false, entry: null })
  const [deleteTarget, setDeleteTarget] = useState(null)

  const filtered = Boolean(employeeId || date)

  function clearFilters() {
    setEmployeeId('')
    setDate('')
    setPage(1)
  }

  async function confirmDelete() {
    try {
      await deleteEntry(deleteTarget.id).unwrap()
      toast.success('Roster entry deleted')
      setDeleteTarget(null)
    } catch (error) {
      toast.error('Roster entry not deleted', { description: normalizeError(error).message })
    }
  }

  // The employee filter options: "All employees" first, then every employee.
  const employeeOptions = [{ value: '', label: 'All employees' }]
  if (employees.data) {
    for (const employee of employees.data.items) {
      employeeOptions.push({ value: employee.id, label: '#' + employee.employeeCode + ' ' + fullName(employee) })
    }
  }

  let emptyTitle = 'No roster entries yet'
  let emptyText = 'Shifts assigned to you will appear here.'
  if (organisation) {
    emptyText = canManage ? 'Assign a shift to an employee for a date range.' : 'Roster entries will appear here.'
  }
  if (filtered) {
    emptyTitle = 'No matching roster entries'
    emptyText = 'Try another employee or date, or clear the filters.'
  }

  // The text of the delete confirmation dialog.
  let deleteDescription = ''
  if (deleteTarget) {
    deleteDescription =
      deleteTarget.shift.name + ' for ' + fullName(deleteTarget.employee) + ', ' + formatDate(deleteTarget.startDate) + ' to ' + formatDate(deleteTarget.endDate) + '.'
  }

  return (
    <Card>
      <ListToolbar showClear={filtered} onClear={clearFilters}>
        {organisation ? (
          <FilterSelect
            id="roster-employee-filter"
            label="Employee"
            value={employeeId}
            onChange={(value) => {
              setEmployeeId(value)
              setPage(1)
            }}
            options={employeeOptions}
          />
        ) : null}
        {/* Phones: label above, the date input fills its column of the filter bar. */}
        <div className="flex min-w-0 flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-2">
          <label htmlFor="roster-date" className="text-[13px] text-muted-foreground">
            On date
          </label>
          <Input
            id="roster-date"
            type="date"
            value={date}
            onChange={(event) => {
              setDate(event.target.value)
              setPage(1)
            }}
            className="w-full min-w-0 sm:w-auto"
          />
        </div>
        {canManage ? (
          <Button className="col-span-2 sm:ml-auto" onClick={() => setFormState({ open: true, entry: null })}>
            <CalendarPlusIcon aria-hidden="true" />
            Assign shift
          </Button>
        ) : null}
      </ListToolbar>

      {roster.isLoading ? <LoadingRows /> : null}
      {roster.isError ? <ErrorState error={roster.error} onRetry={roster.refetch} /> : null}
      {roster.data && roster.data.items.length === 0 ? <EmptyState filtered={filtered} title={emptyTitle} text={emptyText} /> : null}
      {roster.data && roster.data.items.length > 0 ? (
        <div aria-busy={roster.isFetching}>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {organisation ? <TableHead>Employee</TableHead> : null}
                {/* Below 1024px these columns move under the employee (or the shift). */}
                <TableHead className={organisation ? 'hidden lg:table-cell' : undefined}>Shift</TableHead>
                <TableHead className="hidden lg:table-cell">Working days</TableHead>
                <TableHead className="hidden lg:table-cell">From</TableHead>
                <TableHead className="hidden lg:table-cell">To</TableHead>
                <TableHead>Period</TableHead>
                {canManage ? (
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody className={roster.isFetching ? 'opacity-60' : undefined}>
              {roster.data.items.map((entry) => (
                <TableRow key={entry.id}>
                  {organisation ? (
                    <TableCell>
                      <span className="font-medium">{fullName(entry.employee)}</span>
                      <span className="block text-xs text-muted-foreground">#{entry.employee ? entry.employee.employeeCode : ''}</span>
                      {/* Phones and tablets: shift, dates and working days. */}
                      <TableCellNote>
                        {entry.shift.name + ' ' + shiftTimeText(entry.shift) + ' · ' + formatDate(entry.startDate) + ' – ' + formatDate(entry.endDate) + ' · ' + workingDaysText(entry.shift.workingDays)}
                      </TableCellNote>
                    </TableCell>
                  ) : null}
                  <TableCell className={organisation ? 'hidden lg:table-cell' : undefined}>
                    <span className="font-medium">{entry.shift.name}</span>
                    <span className="block text-xs text-muted-foreground tabular-nums">{shiftTimeText(entry.shift)}</span>
                    {/* Own roster on phones and tablets: dates and working days. */}
                    {organisation ? null : <TableCellNote>{formatDate(entry.startDate) + ' – ' + formatDate(entry.endDate) + ' · ' + workingDaysText(entry.shift.workingDays)}</TableCellNote>}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell text-muted-foreground">{workingDaysText(entry.shift.workingDays)}</TableCell>
                  <TableCell className="hidden lg:table-cell">{formatDate(entry.startDate)}</TableCell>
                  <TableCell className="hidden lg:table-cell">{formatDate(entry.endDate)}</TableCell>
                  <TableCell>
                    <Badge variant={PERIOD_VARIANT[entry.period]} dot>{PERIOD_TEXT[entry.period]}</Badge>
                  </TableCell>
                  {canManage ? (
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        {entry.period !== 'ended' ? (
                          <Button variant="row" size="sm" onClick={() => setFormState({ open: true, entry: entry })}>
                            <PencilIcon aria-hidden="true" />
                            <span className="sr-only lg:not-sr-only">Edit</span>
                          </Button>
                        ) : null}
                        {entry.period === 'future' ? (
                          <Button variant="row-danger" size="sm" onClick={() => setDeleteTarget(entry)}>
                            <Trash2Icon aria-hidden="true" />
                            <span className="sr-only lg:not-sr-only">Delete</span>
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination meta={roster.data.meta} onPageChange={setPage} isFetching={roster.isFetching} />
        </div>
      ) : null}

      <RosterFormDialog
        open={formState.open}
        entry={formState.entry}
        onOpenChange={(open) => {
          if (!open) {
            setFormState({ open: false, entry: null })
          }
        }}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null)
          }
        }}
        title="Delete this roster entry?"
        description={deleteDescription}
        confirmText="Delete"
        destructive
        isWorking={deleteState.isLoading}
        onConfirm={confirmDelete}
      />
    </Card>
  )
}

export default function ShiftsPage() {
  const { can, scope } = useSession()
  const own = useOwnEmployee()
  const [tab, setTab] = useState('shifts')
  const canManage = can('shifts:manage')

  // An Employee (or anyone without the shift list): only their own roster.
  if (scope !== 'all' || !can('shifts:view')) {
    return (
      <>
        <PageHeader title="My Roster" description="Your assigned shifts and their date ranges." />
        <RosterSection organisation={false} canManage={false} />
      </>
    )
  }

  // Tab choices; "My roster" only with an own employee record.
  const tabOptions = [
    { value: 'shifts', label: 'Shifts' },
    { value: 'roster', label: 'Roster' },
  ]
  if (own.employee) {
    tabOptions.push({ value: 'mine', label: 'My roster' })
  }

  return (
    <>
      <PageHeader title="Shifts" description="Regular shifts, and who works which shift in which date range." />
      {/* Tabs switch between Shifts, Roster and My roster. */}
      <SegmentedTabs label="Shifts view" options={tabOptions} value={tab} onChange={setTab} className="mb-4" />
      {tab === 'shifts' ? <ShiftsSection canManage={canManage} /> : null}
      {tab === 'roster' ? <RosterSection organisation={true} canManage={canManage} /> : null}
      {tab === 'mine' && own.employee ? <RosterSection organisation={false} canManage={false} onlyEmployeeId={own.employee.id} /> : null}
    </>
  )
}
