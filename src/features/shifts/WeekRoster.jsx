// Main purpose: Week roster showing each employee's shift for every day of a week.
// The week roster: who works which shift on each day of one week.
//   HR / Super Admin (Shifts page): everyone; with shifts:manage a cell opens the
//     form to assign a shift or change an entry.
// Wide screens show the whole week; smaller screens show one day at a time.
import { CalendarPlusIcon, ChevronLeftIcon, ChevronRightIcon, PlusIcon } from 'lucide-react'
import { useState } from 'react'
import { FilterSelect, SearchBox } from '@/components/ListToolbar'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useSession } from '@/features/auth/useSession'
import { useListDepartmentsQuery } from '@/features/departments/departmentsApi'
import { useListEmployeesQuery } from '@/features/employees/employeesApi'
import { COLUMN_HEADINGS, addDays, buildWeekCells, todayInBangladesh } from '@/lib/calendarDates'
import { formatDate, fullName, shiftTimeText } from '@/lib/format'
import { cn } from '@/lib/utils'
import { RosterFormDialog } from './RosterFormDialog'
import { useGetRosterWeekQuery } from './shiftsApi'

// Each shift of the week gets one of these colours (the name is always written too).
const SHIFT_COLORS = ['bg-chart-1', 'bg-chart-4', 'bg-chart-3', 'bg-chart-2']

// Gives each shift a stable colour based on its time and name.
// { shiftId: colour class }, so a shift has the same colour in the whole week.
function chooseColors(entries) {
  const shifts = {}
  for (const entry of entries) {
    shifts[entry.shift.id] = entry.shift
  }
  const sorted = Object.values(shifts).sort((a, b) => a.startTime.localeCompare(b.startTime) || a.name.localeCompare(b.name))
  const colors = {}
  sorted.forEach((shift, index) => {
    colors[shift.id] = SHIFT_COLORS[index % SHIFT_COLORS.length]
  })
  return colors
}

// The roster entry of one employee that covers one day, or undefined.
// (One employee's entries never overlap.)
function findEntry(entries, employeeId, dateText) {
  return entries.find((entry) => entry.employee && entry.employee.id === employeeId && entry.startDate <= dateText && entry.endDate >= dateText)
}

// What one employee does on one day: the shift, "Day off" or nothing assigned.
//   onAssign, onEdit  undefined = read-only
function DayCell({ entry, cell, color, employee, onAssign, onEdit }) {
  if (!entry) {
    if (onAssign) {
      return (
        <button
          type="button"
          onClick={onAssign}
          aria-label={'Assign a shift to ' + fullName(employee) + ' on ' + formatDate(cell.dateText)}
          className="flex h-12 w-full items-center justify-center rounded-md border border-dashed text-muted-foreground transition-colors hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <PlusIcon className="size-4" aria-hidden="true" />
        </button>
      )
    }
    return <p className="flex h-12 items-center justify-center text-xs text-muted-foreground">No shift</p>
  }

  // A roster entry shows "Day off" when the shift does not work that weekday.
  const isDayOff = !entry.shift.workingDays.includes(cell.weekday)
  let content
  if (isDayOff) {
    content = <span className="m-auto text-xs text-muted-foreground">Day off</span>
  } else {
    content = (
      <>
        <span className={cn('w-1 shrink-0 rounded-full', color)} aria-hidden="true" />
        <span className="min-w-0 flex-1 text-left">
          <span className="block truncate text-xs font-medium">{entry.shift.name}</span>
          <span className="block truncate text-[11px] text-muted-foreground tabular-nums">{entry.shift.startTime + '–' + entry.shift.endTime}</span>
        </span>
      </>
    )
  }

  const boxClass = cn('flex h-12 w-full gap-2 rounded-md p-1.5', isDayOff ? 'border border-dashed' : 'bg-muted')
  const title = entry.shift.name + ' · ' + shiftTimeText(entry.shift) + ' · ' + formatDate(entry.startDate) + ' – ' + formatDate(entry.endDate)

  // Ended entries are history and cannot be changed.
  if (onEdit && entry.period !== 'ended') {
    return (
      <button
        type="button"
        onClick={onEdit}
        title={title}
        aria-label={'Change the shift of ' + fullName(employee) + ', ' + formatDate(cell.dateText) + ': ' + (isDayOff ? 'day off' : entry.shift.name)}
        className={cn(boxClass, 'transition-colors hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none')}
      >
        {content}
      </button>
    )
  }
  return (
    <div className={boxClass} title={title}>
      {content}
    </div>
  )
}

// Shows the employee's name, code, and designation.
function PersonName({ employee }) {
  return (
    <>
      <span className="block truncate text-sm font-medium">{fullName(employee)}</span>
      <span className="block truncate text-xs font-normal text-muted-foreground">
        {'#' + employee.employeeCode + (employee.designation ? ' · ' + employee.designation.name : '')}
      </span>
    </>
  )
}

// Manages week navigation, filters, roster loading, and cell actions.
export function WeekRoster({ canManage }) {
  const { can, scope } = useSession()
  const today = todayInBangladesh()
  // Any day of the week shown; on small screens it is also the day shown.
  const [referenceDate, setReferenceDate] = useState(today)
  const [search, setSearch] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [page, setPage] = useState(1)
  // The open form: the entry to change, or the values to start a new one with.
  const [formState, setFormState] = useState({ open: false, entry: null, startWith: null })

  const cells = buildWeekCells(referenceDate)
  const dates = cells.map((cell) => cell.dateText)

  // Loads active employees for the list and roster entries for the shown week.
  const employees = useListEmployeesQuery({ search: search, departmentId: departmentId, employmentStatus: 'active', sort: 'employeeCode', page: page, limit: 15 })
  const roster = useGetRosterWeekQuery(dates)

  // Department filter: HR / Super Admin only.
  const showDepartments = scope === 'all' && can('departments:view')
  const departments = useListDepartmentsQuery({ limit: 100, sort: 'name' }, { skip: !showDepartments })
  const departmentOptions = [{ value: '', label: 'All departments' }]
  if (departments.data) {
    for (const department of departments.data.items) {
      departmentOptions.push({ value: department.id, label: department.name })
    }
  }

  // Combine loading and error states, then prepare roster entries and colours.
  const isLoading = employees.isLoading || roster.isFetching
  const failed = employees.isError ? employees : roster
  const entries = roster.data || []
  const colors = chooseColors(entries)

  // Adds click handlers only when the user can manage and the day is editable.
  function renderCell(employee, cell) {
    const entry = findEntry(entries, employee.id, cell.dateText)
    let onAssign
    let onEdit
    if (canManage && cell.dateText >= today) {
      onAssign = () => setFormState({ open: true, entry: null, startWith: { employee: employee, startDate: cell.dateText } })
    }
    if (canManage && entry) {
      onEdit = () => setFormState({ open: true, entry: entry, startWith: null })
    }
    return <DayCell entry={entry} cell={cell} color={entry ? colors[entry.shift.id] : ''} employee={employee} onAssign={onAssign} onEdit={onEdit} />
  }

  // Pick the right view: error, loading, empty list, or roster.
  let content
  if (employees.isError || roster.isError) {
    content = <ErrorState error={failed.error} onRetry={failed.refetch} />
  } else if (isLoading) {
    content = <LoadingRows />
  } else if (employees.data.items.length === 0) {
    content = <EmptyState filtered={Boolean(search || departmentId)} title="No employees to show" text={search || departmentId ? 'Try another search or department.' : 'Active employees appear here.'} />
  } else {
    const people = employees.data.items
    const dayCell = cells.find((cell) => cell.dateText === referenceDate)
    content = (
      <>
        {/* Wide screens: the whole week. */}
        <table className="hidden w-full table-fixed border-collapse xl:table">
          <thead className="bg-muted">
            <tr className="border-b border-border">
              <th className="w-48 px-5 py-3 text-left text-xs font-bold tracking-[0.06em] text-foreground uppercase">Employee</th>
              {cells.map((cell, index) => (
                <th key={cell.dateText} scope="col" className="px-1 py-2 text-center text-xs font-bold tracking-[0.06em] text-foreground uppercase">
                  <span className="block text-foreground/80">{COLUMN_HEADINGS[index]}</span>
                  <span
                    className={cn(
                      'mt-0.5 inline-flex size-7 items-center justify-center rounded-full text-sm tabular-nums',
                      cell.dateText === today && 'bg-accent font-semibold text-accent-foreground',
                    )}
                  >
                    {cell.day}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {people.map((employee) => (
              <tr key={employee.id} className="border-b last:border-b-0">
                <th scope="row" className="px-5 py-2 text-left">
                  <PersonName employee={employee} />
                </th>
                {cells.map((cell) => (
                  <td key={cell.dateText} className="px-1 py-2">
                    {renderCell(employee, cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        {/* Smaller screens: choose a day of the week. */}
        <div className="xl:hidden">
          <div className="grid grid-cols-7 gap-1 border-b p-3">
            {cells.map((cell, index) => {
              const isChosen = cell.dateText === referenceDate
              return (
                <button
                  key={cell.dateText}
                  type="button"
                  aria-pressed={isChosen}
                  aria-label={formatDate(cell.dateText)}
                  onClick={() => setReferenceDate(cell.dateText)}
                  className={cn(
                    'flex flex-col items-center rounded-md py-1.5 text-xs focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                    isChosen ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-muted',
                  )}
                >
                  {COLUMN_HEADINGS[index]}
                  <span className="text-sm font-semibold tabular-nums">{cell.day}</span>
                </button>
              )
            })}
          </div>
          <ul className="divide-y">
            {people.map((employee) => (
              <li key={employee.id} className="flex items-center gap-3 px-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <PersonName employee={employee} />
                </div>
                <div className="w-36 shrink-0">{renderCell(employee, dayCell)}</div>
              </li>
            ))}
          </ul>
        </div>
        <Pagination meta={employees.data.meta} onPageChange={setPage} isFetching={employees.isFetching} />
      </>
    )
  }

  return (
    <>
      <Card>
        {/* Week navigation, search, department filter, and assign button. */}
        <div className="flex flex-wrap items-center gap-2 border-b p-4">
          <Button variant="outline" size="icon" aria-label="Previous week" onClick={() => setReferenceDate(addDays(referenceDate, -7))}>
            <ChevronLeftIcon aria-hidden="true" />
          </Button>
          <Button variant="outline" size="icon" aria-label="Next week" onClick={() => setReferenceDate(addDays(referenceDate, 7))}>
            <ChevronRightIcon aria-hidden="true" />
          </Button>
          <Button variant="outline" onClick={() => setReferenceDate(today)} disabled={referenceDate === today}>
            Today
          </Button>
          <p className="mr-auto px-1 text-sm font-medium">{formatDate(dates[0]) + ' – ' + formatDate(dates[6])}</p>
          <SearchBox
            value={search}
            onChange={(value) => {
              setSearch(value)
              setPage(1)
            }}
            placeholder="Search name or ID"
            label="Search employees"
          />
          {showDepartments ? (
            <FilterSelect
              id="week-roster-department"
              label="Department"
              value={departmentId}
              onChange={(value) => {
                setDepartmentId(value)
                setPage(1)
              }}
              options={departmentOptions}
            />
          ) : null}
          {canManage ? (
            <Button onClick={() => setFormState({ open: true, entry: null, startWith: null })}>
              <CalendarPlusIcon aria-hidden="true" />
              Assign shift
            </Button>
          ) : null}
        </div>
        {content}
      </Card>
      <p className="mt-3 text-xs text-muted-foreground">
        Planned shifts only: holidays and approved leave are not shown here.
        {canManage ? ' Choose a day to assign a shift or change it.' : ''}
      </p>
      {/* Opens the form to assign or edit a roster entry. */}
      <RosterFormDialog
        open={formState.open}
        entry={formState.entry}
        startWith={formState.startWith}
        onOpenChange={(open) => {
          if (!open) {
            setFormState({ open: false, entry: null, startWith: null })
          }
        }}
      />
    </>
  )
}
