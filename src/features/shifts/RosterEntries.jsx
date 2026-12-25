import { CalendarPlusIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/ListToolbar'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useListEmployeesQuery } from '@/features/employees/employeesApi'
import { normalizeError } from '@/lib/apiError'
import { formatDate, fullName, shiftTimeText } from '@/lib/format'
import { RosterFormDialog } from './RosterFormDialog'
import { WorkingDays } from './ShiftVisuals'
import { useDeleteRosterEntryMutation, useListRosterQuery } from './shiftsApi'

const PERIOD_TEXT = { future: 'Upcoming', current: 'Current', ended: 'Ended' }
const PERIOD_VARIANT = { future: 'accent', current: 'success', ended: 'neutral' }

// Roster entries as a list, newest first: everyone's (organisation = true) or
// only the own ones (organisation = false).
//   onlyEmployeeId  list only this employee's entries (the user's own). Needed for
//                   HR, the Super Admin and Department Heads, who may see others too.
//   future entries  -> Edit and Delete
//   current entries -> Edit only
//   ended entries   -> no buttons (history)
export function RosterEntries({ organisation, canManage, onlyEmployeeId }) {
  const [page, setPage] = useState(1)
  const [employeeId, setEmployeeId] = useState('')
  const [date, setDate] = useState('')
  const [search, setSearch] = useState('')
  // Used as the search box key: "Clear filters" adds 1, which gives a fresh, empty box.
  const [searchResetCount, setSearchResetCount] = useState(0)
  // The employee filter: the chosen one, or always the own one on "My roster".
  let queryEmployeeId = employeeId
  if (onlyEmployeeId) {
    queryEmployeeId = onlyEmployeeId
  }
  const roster = useListRosterQuery({ page: page, limit: 15, employeeId: queryEmployeeId, date: date, search: search })
  // The employee filter choices (HR / Super Admin only).
  const employees = useListEmployeesQuery({ limit: 100, sort: 'employeeCode' }, { skip: !organisation })
  const [deleteEntry, deleteState] = useDeleteRosterEntryMutation()
  const [formState, setFormState] = useState({ open: false, entry: null })
  const [deleteTarget, setDeleteTarget] = useState(null)

  const filtered = Boolean(employeeId || date || search)

  function clearFilters() {
    setEmployeeId('')
    setDate('')
    setSearch('')
    setPage(1)
    setSearchResetCount((count) => count + 1)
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
    emptyText = 'Try another employee, shift or date, or clear the filters.'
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
        <SearchBox
          key={searchResetCount}
          value={search}
          onChange={(value) => {
            setSearch(value)
            setPage(1)
          }}
          placeholder="Search employee or shift"
          label="Search roster entries"
        />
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
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-border bg-muted px-4 py-2.5 text-xs font-bold tracking-[0.06em] text-foreground uppercase sm:px-5 md:hidden">
            <span>{organisation ? 'Employee' : 'Shift'}</span>
            <span>Dates</span>
            <span>Period</span>
            {canManage ? <span>Action</span> : null}
          </div>
          <div className="hidden gap-x-6 border-b border-border bg-muted px-4 py-2.5 text-xs font-bold tracking-[0.06em] text-foreground uppercase sm:px-5 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-center">
            <span>{organisation ? 'Employee' : 'Shift'}</span>
            <span>Dates</span>
            <div className="flex w-64 items-center justify-between">
              <span>Period</span>
              {canManage ? <span>Action</span> : null}
            </div>
          </div>
          <ul className={roster.isFetching ? 'divide-y opacity-60' : 'divide-y'}>
            {roster.data.items.map((entry) => (
              <li key={entry.id} className="grid gap-x-6 gap-y-2 px-4 py-3 sm:px-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-center">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{organisation ? fullName(entry.employee) : entry.shift.name}</p>
                  <p className="text-[13px] text-muted-foreground tabular-nums">
                    {organisation ? '#' + entry.employee.employeeCode + ' · ' + entry.shift.name + ', ' + shiftTimeText(entry.shift) : shiftTimeText(entry.shift)}
                  </p>
                </div>
                <div className="flex flex-col gap-1">
                  <p className="text-sm">{formatDate(entry.startDate) + ' – ' + formatDate(entry.endDate)}</p>
                  <WorkingDays days={entry.shift.workingDays} />
                </div>
                <div className="flex items-center gap-1 md:w-64 md:justify-end">
                  <Badge variant={PERIOD_VARIANT[entry.period]} dot className="mr-auto md:mr-2">
                    {PERIOD_TEXT[entry.period]}
                  </Badge>
                  {canManage && entry.period !== 'ended' ? (
                    <Button
                      variant="row"
                      size="icon-sm"
                      className="px-0"
                      onClick={() => setFormState({ open: true, entry: entry })}
                      aria-label={'Edit roster entry for ' + (organisation ? fullName(entry.employee) : entry.shift.name)}
                      title="Edit"
                    >
                      <PencilIcon aria-hidden="true" />
                    </Button>
                  ) : null}
                  {canManage && entry.period === 'future' ? (
                    <Button
                      variant="row-danger"
                      size="icon-sm"
                      className="px-0"
                      onClick={() => setDeleteTarget(entry)}
                      aria-label={'Delete roster entry for ' + (organisation ? fullName(entry.employee) : entry.shift.name)}
                      title="Delete"
                    >
                      <Trash2Icon aria-hidden="true" />
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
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
