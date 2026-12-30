// Main purpose: Lets HR and admins manage holidays and weekly weekend days.
// Holiday Calendar page (GET and PUT /api/work-calendar).
// The company's annual and company holidays, plus the Super Admin's weekly
// weekend days setting. Leave requests count only days that are not a weekend
// day and not one of the employee's holidays.
//
// Who may change what (the backend checks the same rules):
//   Super Admin   weekend days and holidays
//   HR            holidays only (the weekend days section is not shown)
//
// Saving: there is one save request for the whole calendar. Adding, editing or
// deleting a holiday builds the new holiday list here and saves it right away,
// sending the stored weekend days back unchanged. The Super Admin's weekend
// save sends the stored holidays back unchanged. Every save also sends updatedAt,
// the version of the calendar this page loaded; if someone else saved in the
// meantime, the backend refuses it (409) and the page loads the latest calendar,
// so nobody's change is lost.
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
import { SegmentedTabs } from '@/components/ui/tabs'
import { useSession } from '@/features/auth/useSession'
import { normalizeError } from '@/lib/apiError'
import { longDateText, MONTH_NAMES, todayInBangladesh } from '@/lib/calendarDates'
import { HOLIDAY_APPLIES_TO_LABELS, HOLIDAY_CATEGORY_LABELS, HOLIDAY_DATE_RULE_LABELS } from '@/lib/format'
import { HolidayFormDialog } from './HolidayFormDialog'
import { useGetWorkCalendarQuery, useSaveWorkCalendarMutation } from './workCalendarApi'

// The days of the week; the position is the day number the backend uses (0 = Sunday).
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

// One holiday of the list.
function HolidayRow({ holiday, isBusy, onEdit, onDelete }) {
  // "Everyone · Religious · Islamic moon sighting" (older holidays have no category).
  let detailText = HOLIDAY_APPLIES_TO_LABELS[holiday.appliesTo]
  if (holiday.category) {
    detailText = detailText + ' · ' + HOLIDAY_CATEGORY_LABELS[holiday.category]
  }
  detailText = detailText + ' · ' + HOLIDAY_DATE_RULE_LABELS[holiday.dateRule]

  return (
    <li className="flex items-center gap-4 px-4 py-3 sm:px-5">
      {/* A small date tile: the month on top, the day number below. */}
      <div className="flex w-12 shrink-0 flex-col items-center rounded-md bg-accent-soft py-1 text-accent-soft-foreground" aria-hidden="true">
        <span className="text-[11px] font-semibold">{MONTH_NAMES[Number(holiday.date.slice(5, 7)) - 1].slice(0, 3)}</span>
        <span className="text-base leading-5 font-semibold tabular-nums">{Number(holiday.date.slice(8, 10))}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 text-sm font-medium">
          {holiday.name}
          {holiday.dateStatus === 'tentative' ? (
            <Badge variant="warning" dot>
              Tentative date
            </Badge>
          ) : null}
        </p>
        <p className="text-[13px] text-muted-foreground">{longDateText(holiday.date)}</p>
        <p className="text-[13px] text-muted-foreground">{detailText}</p>
      </div>
      <div className="flex shrink-0 gap-1">
        <Button variant="row" size="icon-sm" className="px-0" onClick={onEdit} disabled={isBusy} aria-label={'Edit ' + holiday.name} title="Edit">
          <PencilIcon aria-hidden="true" />
        </Button>
        <Button variant="row-danger" size="icon-sm" className="px-0" onClick={onDelete} disabled={isBusy} aria-label={'Delete ' + holiday.name} title="Delete">
          <Trash2Icon aria-hidden="true" />
        </Button>
      </div>
    </li>
  )
}

// The weekend days card. The Super Admin ticks the days and saves them.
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

  // Validate the selected days and save the calendar.
  async function save() {
    setError(null)
    // A week needs at least one working day.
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

  // The stored weekend days as text, e.g. "Saturday, Sunday".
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
            {canEdit ? 'Tick the days the company does not work every week. Leave the box empty if the company works every day.' : null}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {/* Show the save error, then the editable checkboxes or read-only text. */}
        {error ? <Alert variant="danger">{error}</Alert> : null}
        {canEdit ? (
          <>
            {/* One checkbox for each day of the week. */}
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
  // Check the user's role and load the calendar from the API.
  const { isSuperAdmin } = useSession()
  const calendar = useGetWorkCalendarQuery()
  const [saveCalendar, saveState] = useSaveWorkCalendarMutation()

  // The holiday form: open or closed, and which holiday is edited (its position in
  // the list), or null when a new holiday is added.
  // Which holidays are shown: "upcoming" or "past".
  const [period, setPeriod] = useState('upcoming')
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
  // Close the form only when the save succeeds.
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

  // Open the form for a new holiday (null) or an existing one (its index).
  function openForm(index) {
    setFormCount(formCount + 1)
    setForm({ open: true, index: index })
  }

  const header = <PageHeader title="Holiday Calendar" description="Manage company holidays throughout the year." />

  // Show a loading or error screen until the calendar is ready.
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

  // The holidays to show: coming ones first-to-last, or past ones newest first.
  // "index" is the position in data.holidays; Edit and Delete need it.
  const today = todayInBangladesh()
  const upcoming = []
  const past = []
  data.holidays.forEach((holiday, index) => {
    if (holiday.date >= today) {
      upcoming.push({ holiday: holiday, index: index })
    } else {
      past.unshift({ holiday: holiday, index: index })
    }
  })
  const shownHolidays = period === 'past' ? past : upcoming

  // Look up the holiday being edited and the one waiting for deletion.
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
        {!data.configured ? <Alert variant="warning">The holiday calendar has not been set up yet.</Alert> : null}

        {/* A new card (key) after each save, so the ticks show the saved days. */}
        {isSuperAdmin ? (
          <WeekendDaysCard key={data.updatedAt || 'new'} calendar={data} canEdit isBusy={isBusy} onSave={saveWholeCalendar} />
        ) : null}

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
            <div className="px-5 pt-4 pb-4">
              <SegmentedTabs
                label="Which holidays"
                options={[
                  { value: 'upcoming', label: 'Upcoming (' + upcoming.length + ')' },
                  { value: 'past', label: 'Past (' + past.length + ')' },
                ]}
                value={period}
                onChange={setPeriod}
              />
            </div>
            {shownHolidays.length === 0 ? (
              <p className="border-t px-5 py-5 text-sm text-muted-foreground">{period === 'past' ? 'No past holidays.' : 'No upcoming holidays.'}</p>
            ) : (
              <>
                <div className="flex items-center gap-4 border-y border-border bg-muted px-4 py-2.5 text-xs font-bold tracking-[0.06em] text-foreground uppercase sm:px-5">
                  <span className="w-12 shrink-0 text-center">Date</span>
                  <span className="min-w-0 flex-1">Holiday</span>
                  <span className="shrink-0">Action</span>
                </div>
                <ul className="divide-y">
                  {shownHolidays.map(({ holiday, index }) => (
                    <HolidayRow
                      key={holiday.date + holiday.appliesTo}
                      holiday={holiday}
                      isBusy={isBusy}
                      onEdit={() => openForm(index)}
                      onDelete={() => setDeleteIndex(index)}
                    />
                  ))}
                </ul>
              </>
            )}
          </Card>
        ) : null}
      </div>

      {/* Add or edit a holiday in the form dialog. */}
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
      {/* Ask for confirmation before deleting a holiday. */}
      <ConfirmDialog
        open={deleteIndex !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteIndex(null)
          }
        }}
        title={'Delete ' + deleteName + '?'}
        description="The holiday is removed from the holiday calendar. Leave requests that were already sent keep their number of days."
        confirmText="Delete"
        destructive
        isWorking={saveState.isLoading}
        onConfirm={confirmDelete}
      />
    </>
  )
}
