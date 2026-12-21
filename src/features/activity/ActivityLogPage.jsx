// Activity Log page (GET /api/activity). Read-only: entries are never edited or deleted.
// Super Admin and HR (scope "all") see everyone's entries; a user with scope "self"
// sees only their own, so the Person search is hidden for them.
import { useState } from 'react'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/ListToolbar'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { UserAvatar } from '@/components/UserAvatar'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useSession } from '@/features/auth/useSession'
import { useListParams } from '@/hooks/useListParams'
import { addDays, getToday, longDateText } from '@/lib/calendarDates'
import { activityLabel, formatTime, fullName } from '@/lib/format'
import { useListActivityLogsQuery } from './activityApi'

const DEFAULTS = { search: '', module: '', action: '', from: '', to: '' }

// The modules that write log entries, with the actions each one logs
// (the same names the backend services use when they call logActivity).
const MODULES = [
  { value: 'announcements', label: 'Announcements', actions: ['announcement.create', 'announcement.update', 'announcement.publish', 'announcement.delete'] },
  { value: 'attendance', label: 'Attendance', actions: ['attendance.clock_in', 'attendance.clock_out', 'attendance.add', 'attendance.correct'] },
  { value: 'auth', label: 'Login & password', actions: ['auth.login', 'auth.login_failed', 'auth.login_blocked', 'auth.logout', 'auth.password_change'] },
  { value: 'departments', label: 'Departments', actions: ['department.create', 'department.update', 'department.activate', 'department.deactivate', 'department.delete'] },
  { value: 'designations', label: 'Designations', actions: ['designation.create', 'designation.update', 'designation.activate', 'designation.deactivate', 'designation.delete'] },
  {
    value: 'employees',
    label: 'Employees',
    actions: ['employee.create', 'employee.update', 'employee.password_reset', 'employee_document.upload', 'employee_document.delete'],
  },
  { value: 'events', label: 'Events', actions: ['event.create', 'event.update', 'event.delete', 'event.cover_update', 'event.cover_remove'] },
  {
    value: 'leave',
    label: 'Leave',
    actions: [
      'leave.request',
      'leave.cancel',
      'leave.approve',
      'leave.reject',
      'leave.document_upload',
      'leave_type.create',
      'leave_type.update',
      'leave_type.activate',
      'leave_type.deactivate',
      'leave_type.delete',
      'work_calendar.update',
    ],
  },
  { value: 'profile', label: 'Profile', actions: ['profile.update', 'profile.photo_update', 'profile.photo_remove'] },
  { value: 'reports', label: 'Reports', actions: ['report.export'] },
  { value: 'roles', label: 'Roles', actions: ['role.create', 'role.update', 'role.activate', 'role.deactivate', 'user.permissions_update'] },
  {
    value: 'tasks',
    label: 'Tasks',
    actions: ['task.create', 'task.update', 'task.reassign', 'task.start', 'task.progress', 'task.submit', 'task.complete', 'task.return', 'task.cancel'],
  },
  {
    value: 'shifts',
    label: 'Shifts',
    actions: ['shift.create', 'shift.update', 'shift.activate', 'shift.deactivate', 'roster.create', 'roster.update', 'roster.delete'],
  },
  { value: 'users', label: 'Users', actions: ['user.create', 'user.update', 'user.role_change', 'user.password_reset'] },
]

// The name of a module, as in the Module filter.
function moduleLabel(value) {
  const found = MODULES.find((item) => item.value === value)
  return found ? found.label : value
}

// The day an entry was written: "YYYY-MM-DD" in the viewer's time zone, the same as
// the time shown beside it. (en-CA writes dates as YYYY-MM-DD.)
function dayOf(log) {
  return new Date(log.createdAt).toLocaleDateString('en-CA')
}

// "Today", "Yesterday" or "Wednesday, 16 December 2026".
function dayHeading(day) {
  const today = getToday().text
  if (day === today) {
    return 'Today'
  }
  if (day === addDays(today, -1)) {
    return 'Yesterday'
  }
  return longDateText(day)
}

// Puts the entries into one group per day: [{ day, logs }], newest first
// (the order the backend sends them in).
function groupByDay(logs) {
  const groups = []
  for (const log of logs) {
    const day = dayOf(log)
    let group = groups[groups.length - 1]
    if (!group || group.day !== day) {
      group = { day: day, logs: [] }
      groups.push(group)
    }
    group.logs.push(log)
  }
  return groups
}

// One entry: who, what and when. No person = done by the system (for example a
// failed login with an unknown email).
function ActivityRow({ log }) {
  return (
    <li className="flex gap-3 px-4 py-3 sm:px-5">
      {log.actor ? <UserAvatar person={log.actor} /> : <span className="size-8 shrink-0 rounded-full bg-muted" aria-hidden="true" />}
      <div className="min-w-0 flex-1">
        <p className="text-sm break-words">{log.description || activityLabel(log.action)}</p>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          {log.actor ? fullName(log.actor) + ' (' + log.actor.email + ')' : 'System'}
          {' · ' + activityLabel(log.action)}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <time dateTime={log.createdAt} className="text-[13px] text-muted-foreground tabular-nums">
          {formatTime(log.createdAt)}
        </time>
        <span className="hidden sm:block">
          <Badge variant="neutral">{moduleLabel(log.module)}</Badge>
        </span>
      </div>
    </li>
  )
}

// A labelled date input (the same as on the Attendance page).
function DateFilter({ id, label, value, onChange }) {
  return (
    // Phones: label above, the input fills its column of the filter bar.
    <div className="flex min-w-0 flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-2">
      <label htmlFor={id} className="text-[13px] text-muted-foreground">
        {label}
      </label>
      <Input id={id} type="date" value={value} onChange={(event) => onChange(event.target.value)} className="w-full min-w-0 sm:w-auto" />
    </div>
  )
}

export default function ActivityLogPage() {
  const { scope } = useSession()
  const organisation = scope === 'all'
  const { params, setParam, clear } = useListParams(DEFAULTS)
  // Used as the search box key: "Clear filters" adds 1, which gives a fresh, empty box.
  const [searchResetCount, setSearchResetCount] = useState(0)

  // Choices for the Module filter, and the module that is chosen now (or null).
  const moduleOptions = [{ value: '', label: 'All modules' }]
  let chosenModule = null
  for (const moduleItem of MODULES) {
    moduleOptions.push({ value: moduleItem.value, label: moduleItem.label })
    if (moduleItem.value === params.module) {
      chosenModule = moduleItem
    }
  }

  // Choices for the Action filter: only the actions of the chosen module.
  // An action that does not belong to the chosen module (for example after the
  // module was changed) is not used.
  const actionOptions = [{ value: '', label: 'All actions' }]
  let actionFilter = ''
  if (chosenModule) {
    for (const action of chosenModule.actions) {
      actionOptions.push({ value: action, label: activityLabel(action) })
      if (action === params.action) {
        actionFilter = action
      }
    }
  }

  // Sending from > to would be refused by the backend; show it here instead.
  const rangeInvalid = Boolean(params.from && params.to && params.from > params.to)
  // New entries are written all the time, so the list is loaded fresh every time the page opens.
  const logs = useListActivityLogsQuery({ ...params, action: actionFilter, limit: 20 }, { skip: rangeInvalid, refetchOnMountOrArgChange: true })

  const filtered = Boolean(params.search || params.module || actionFilter || params.from || params.to)

  function clearFilters() {
    clear(['search', 'module', 'action', 'from', 'to'])
    setSearchResetCount((count) => count + 1)
  }

  return (
    <>
      <PageHeader
        title="Activity Log"
        description={organisation ? 'Who did what in the system, and when. Entries can never be changed.' : 'Your own actions in the system.'}
      />

      <Card>
        <ListToolbar onClear={clearFilters} showClear={filtered}>
          {organisation ? (
            <SearchBox
              key={searchResetCount}
              value={params.search}
              onChange={(value) => setParam('search', value)}
              placeholder="Search person (name or email)"
              label="Search person"
            />
          ) : null}
          <FilterSelect id="activity-module" label="Module" value={params.module} onChange={(value) => setParam('module', value)} options={moduleOptions} />
          {chosenModule ? (
            <FilterSelect id="activity-action" label="Action" value={actionFilter} onChange={(value) => setParam('action', value)} options={actionOptions} />
          ) : null}
          <DateFilter id="activity-from" label="From" value={params.from} onChange={(value) => setParam('from', value)} />
          <DateFilter id="activity-to" label="To" value={params.to} onChange={(value) => setParam('to', value)} />
        </ListToolbar>

        {rangeInvalid ? <EmptyState filtered title="Check the dates" text="The From date must be on or before the To date." /> : null}
        {!rangeInvalid && logs.isLoading ? <LoadingRows /> : null}
        {!rangeInvalid && logs.isError ? <ErrorState error={logs.error} onRetry={logs.refetch} /> : null}
        {!rangeInvalid && logs.data && logs.data.items.length === 0 ? (
          <EmptyState
            filtered={filtered}
            title={filtered ? 'No matching entries' : 'No activity yet'}
            text={filtered ? 'Try different filters or clear them.' : 'Actions such as logins and record changes will appear here.'}
          />
        ) : null}
        {!rangeInvalid && logs.data && logs.data.items.length > 0 ? (
          <div aria-busy={logs.isFetching}>
            <div className={logs.isFetching ? 'opacity-60' : undefined}>
              <div className="flex items-center gap-3 border-b border-border bg-muted px-4 py-2.5 text-xs font-bold tracking-[0.06em] text-foreground uppercase sm:px-5">
                <span className="size-8 shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1">Activity</span>
                <span className="shrink-0 text-right">Time &amp; module</span>
              </div>
              {groupByDay(logs.data.items).map((group) => (
                <section key={group.day} className="border-b last:border-b-0">
                  <h2 className="bg-muted/40 px-4 py-2 text-[13px] font-medium sm:px-5">{dayHeading(group.day)}</h2>
                  <ul className="divide-y">
                    {group.logs.map((log) => (
                      <ActivityRow key={log.id} log={log} />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
            <Pagination meta={logs.data.meta} onPageChange={(page) => setParam('page', page)} isFetching={logs.isFetching} />
          </div>
        ) : null}
      </Card>
    </>
  )
}
