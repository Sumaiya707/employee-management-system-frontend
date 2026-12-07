// Work calendar page (GET and PUT /api/work-calendar).
// The company's weekly weekend days and holidays. Leave requests count only the
// other days (working days), and employees cannot request leave until the Super
// Admin has saved the weekend days at least once.
//
// Who may change what (the backend checks the same rules):
//   Super Admin   weekend days and holidays
//   HR            holidays only (the weekend days are shown read-only)
//
// Saving: there is one save request for the whole calendar. Adding, editing or
// deleting a holiday builds the new holiday list here and saves it right away.
// Every save also sends updatedAt, the version of the calendar this page loaded;
// if someone else saved in the meantime, the backend refuses it (409) and the page
// loads the latest calendar, so nobody's change is lost.
import { PencilIcon, PlusIcon, Trash2Icon, Loader2Icon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { PageHeader } from '@/components/PageHeader'
import { ErrorState, LoadingBlock } from '@/components/QueryState'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableCellNote, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useSession } from '@/features/auth/useSession'
import { normalizeError } from '@/lib/apiError'
import { HOLIDAY_APPLIES_TO_LABELS, HOLIDAY_CATEGORY_LABELS, HOLIDAY_DATE_RULE_LABELS, formatDate } from '@/lib/format'
import { HolidayFormDialog } from './HolidayFormDialog'
import { useGetWorkCalendarQuery, useSaveWorkCalendarMutation } from './workCalendarApi'

// The days of the week; the position is the day number the backend uses (0 = Sunday).
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

// The weekend days card. The Super Admin ticks the days and saves them; HR only sees them.
function WeekendDaysCard({ calendar, canEdit, isBusy, onSave }) {
  // The ticked days while editing. Nothing is saved until "Save weekend days".
  const [weekendDays, setWeekendDays] = useState(calendar.weekendDays)
  const [error, setError] = useState(null)

  // Ticks or unticks one weekday. React state is never changed directly: we build a
  // NEW list and give it to setWeekendDays, and React draws the checkboxes again.
  function toggleWeekday(day) {
    if (weekendDays.includes(day)) {
      const remaining = []
      for (const weekendDay of weekendDays) {
        if (weekendDay !== day) {
          remaining.push(weekendDay)
        }
      }
      setWeekendDays(remaining)
    } else {
      setWeekendDays([...weekendDays, day])
    }
  }

  async function save() {
    setError(null)
    if (weekendDays.length === 7) {
      setError('At least one day of the week must be a working day.')
      return
    }
    // The holidays are sent back unchanged: only the weekend days change here.
    const problem = await onSave(weekendDays, calendar.holidays, 'Weekend days saved')
    if (problem) {
      setError(problem)
    }
  }

  // HR: the stored weekend days as text, e.g. "Saturday, Sunday".
  const names = []
  for (const day of calendar.weekendDays) {
    names.push(WEEKDAYS[day])
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Weekly weekend days</CardTitle>
          <CardDescription>
            {canEdit
              ? 'Tick the days the company does not work every week. Leave the box empty if the company works every day.'
              : 'Only the Super Admin can change the weekend days.'}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error ? <Alert variant="danger">{error}</Alert> : null}
        {canEdit ? (
          <>
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              {WEEKDAYS.map((name, day) => (
                <label key={name} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" className="size-4" checked={weekendDays.includes(day)} onChange={() => toggleWeekday(day)} />
                  {name}
                </label>
              ))}
            </div>
            <div className="flex justify-end">
              <Button onClick={save} disabled={isBusy}>
                {isBusy ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
                Save weekend days
              </Button>
            </div>
          </>
        ) : (
          <p className="text-sm">{names.length > 0 ? names.join(', ') : 'No weekend days: the company works every day.'}</p>
        )}
      </CardContent>
    </Card>
  )
}

export default function WorkCalendarPage() {
  const { isSuperAdmin } = useSession()
  const calendar = useGetWorkCalendarQuery()
  const [saveCalendar, saveState] = useSaveWorkCalendarMutation()

  // The holiday form: open or closed, and which holiday is edited (its position in
  // the list), or null when a new holiday is added.
  const [form, setForm] = useState({ open: false, index: null })
  // Counts up each time the form opens, so it always starts with fresh values.
  const [formCount, setFormCount] = useState(0)
  // The position of the holiday waiting for the delete confirmation, or null.
  const [deleteIndex, setDeleteIndex] = useState(null)

  /**
   * Saves the whole calendar: the given weekend days and holiday list.
   * Gives back null when it worked, or an error message to show.
   */
  async function saveWholeCalendar(weekendDays, holidays, successText) {
    try {
      // .unwrap() turns an error answer from the backend into an error for the catch block.
      await saveCalendar({ weekendDays: weekendDays, holidays: holidays, updatedAt: calendar.data.updatedAt }).unwrap()
      toast.success(successText)
      return null
    } catch (error) {
      const problem = normalizeError(error)
      // 409: someone else saved first. Load their newer calendar, so the next
      // change starts from it.
      if (problem.status === 409) {
        calendar.refetch()
      }
      // Show the backend's first field message (e.g. "2026-05-01 is listed twice
      // for the same employees"), or its general message.
      const fieldMessages = Object.values(problem.fieldErrors)
      if (fieldMessages.length > 0) {
        return fieldMessages[0]
      }
      return problem.message
    }
  }

  // Called by the holiday form with the entered values. Builds the new holiday list
  // (the new holiday added, or the edited one replaced) and saves it.
  async function saveHoliday(values) {
    const holidays = []
    for (let position = 0; position < calendar.data.holidays.length; position++) {
      if (position === form.index) {
        holidays.push(values) // the edited holiday takes the place of the old one
      } else {
        holidays.push(calendar.data.holidays[position])
      }
    }
    let successText = 'Holiday updated'
    if (form.index === null) {
      holidays.push(values) // a new holiday (the backend sorts the list by date)
      successText = 'Holiday added'
    }
    const problem = await saveWholeCalendar(calendar.data.weekendDays, holidays, successText)
    if (!problem) {
      setForm({ open: false, index: null })
    }
    return problem
  }

  // Deletes the holiday waiting for confirmation: the new list is every other holiday.
  async function confirmDelete() {
    const holidays = []
    for (let position = 0; position < calendar.data.holidays.length; position++) {
      if (position !== deleteIndex) {
        holidays.push(calendar.data.holidays[position])
      }
    }
    const problem = await saveWholeCalendar(calendar.data.weekendDays, holidays, 'Holiday deleted')
    if (problem) {
      toast.error('Holiday not deleted', { description: problem })
    }
    setDeleteIndex(null)
  }

  function openForm(index) {
    setFormCount(formCount + 1)
    setForm({ open: true, index: index })
  }

  const header = <PageHeader title="Work Calendar" description="Weekend days and holidays. Leave is counted in working days only." />

  if (calendar.isLoading) {
    return (
      <>
        {header}
        <LoadingBlock />
      </>
    )
  }
  if (calendar.isError) {
    return (
      <>
        {header}
        <ErrorState error={calendar.error} onRetry={calendar.refetch} />
      </>
    )
  }

  const data = calendar.data
  // While a save is running or the newest calendar is loading, the buttons wait,
  // so the next change always starts from the latest version.
  const isBusy = saveState.isLoading || calendar.isFetching

  let editedHoliday = null
  if (form.index !== null) {
    editedHoliday = data.holidays[form.index]
  }
  let deleteName = ''
  if (deleteIndex !== null && data.holidays[deleteIndex]) {
    deleteName = data.holidays[deleteIndex].name
  }

  return (
    <>
      {header}
      <div className="flex flex-col gap-6">
        {!data.configured ? (
          <Alert variant="warning">
            {isSuperAdmin
              ? 'The work calendar has not been set up yet. Save the weekend days first; then holidays can be added. Employees cannot request leave until then.'
              : 'The work calendar has not been set up yet. The Super Admin must save the weekend days first.'}
          </Alert>
        ) : null}

        {/* A new card (key) after each save, so the ticks show the saved days. */}
        <WeekendDaysCard key={data.updatedAt || 'new'} calendar={data} canEdit={isSuperAdmin} isBusy={isBusy} onSave={saveWholeCalendar} />

        {data.configured ? (
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Holidays</CardTitle>
                <CardDescription>Holidays are not counted as leave days. Tentative and confirmed holidays both count as a day off.</CardDescription>
              </div>
              <Button onClick={() => openForm(null)} disabled={isBusy}>
                <PlusIcon aria-hidden="true" />
                New holiday
              </Button>
            </CardHeader>
            {/* The table runs edge to edge, like the other lists. */}
            <div className="pt-4">
              {data.holidays.length === 0 ? <p className="px-5 pb-5 text-sm text-muted-foreground">No holidays added.</p> : null}
              {data.holidays.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      {/* Below 1024px Date, Category and Holiday for move under the name. */}
                      <TableHead className="hidden lg:table-cell">Date</TableHead>
                      <TableHead>Holiday</TableHead>
                      <TableHead className="hidden lg:table-cell">Category</TableHead>
                      <TableHead className="hidden lg:table-cell">Holiday for</TableHead>
                      <TableHead>Date status</TableHead>
                      <TableHead>
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.holidays.map((holiday, index) => (
                      <TableRow key={holiday.date + holiday.appliesTo}>
                        <TableCell className="hidden lg:table-cell whitespace-nowrap tabular-nums">{formatDate(holiday.date)}</TableCell>
                        <TableCell className="whitespace-normal lg:whitespace-nowrap">
                          <p className="font-medium">{holiday.name}</p>
                          <p className="text-xs text-muted-foreground">{HOLIDAY_DATE_RULE_LABELS[holiday.dateRule]}</p>
                          {/* Phones and tablets: date, category and who the holiday is for. */}
                          <TableCellNote>
                            {formatDate(holiday.date) + ' · ' + (holiday.category ? HOLIDAY_CATEGORY_LABELS[holiday.category] : 'Category not set') + ' · ' + HOLIDAY_APPLIES_TO_LABELS[holiday.appliesTo]}
                          </TableCellNote>
                        </TableCell>
                        {/* Older holidays have no category until they are edited. */}
                        <TableCell className={holiday.category ? 'hidden lg:table-cell' : 'hidden lg:table-cell text-muted-foreground'}>
                          {holiday.category ? HOLIDAY_CATEGORY_LABELS[holiday.category] : 'Not set'}
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">{HOLIDAY_APPLIES_TO_LABELS[holiday.appliesTo]}</TableCell>
                        <TableCell>
                          {holiday.dateStatus === 'tentative' ? <Badge variant="warning" dot>Tentative</Badge> : <Badge variant="success" dot>Confirmed</Badge>}
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-1">
                            <Button variant="row" size="sm" onClick={() => openForm(index)} disabled={isBusy}>
                              <PencilIcon aria-hidden="true" />
                              <span className="sr-only lg:not-sr-only">Edit</span>
                            </Button>
                            <Button variant="row-danger" size="sm" onClick={() => setDeleteIndex(index)} disabled={isBusy}>
                              <Trash2Icon aria-hidden="true" />
                              <span className="sr-only lg:not-sr-only">Delete</span>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : null}
            </div>
          </Card>
        ) : null}
      </div>

      <HolidayFormDialog
        open={form.open}
        holiday={editedHoliday}
        formKey={formCount}
        onOpenChange={(open) => {
          if (!open) {
            setForm({ open: false, index: null })
          }
        }}
        onSave={saveHoliday}
      />
      <ConfirmDialog
        open={deleteIndex !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteIndex(null)
          }
        }}
        title={'Delete ' + deleteName + '?'}
        description="The holiday is removed from the work calendar. Leave requests that were already sent keep their number of days."
        confirmText="Delete"
        destructive
        isWorking={saveState.isLoading}
        onConfirm={confirmDelete}
      />
    </>
  )
}
