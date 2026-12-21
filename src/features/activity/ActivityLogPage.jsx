// Activity Log page (GET /api/activity). Read-only: entries are never edited or deleted.
// Super Admin and HR (scope "all") see everyone's entries; a user with scope "self"
// sees only their own, so the Person search is hidden for them.
import { useState } from 'react'
import {
  Activity,
  Briefcase,
  Building2,
  CalendarClock,
  CalendarDays,
  CalendarOff,
  Clock,
  FileText,
  KeyRound,
  ListChecks,
  Megaphone,
  ShieldCheck,
  UserCog,
  UserRound,
  Users,
} from 'lucide-react'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/ListToolbar'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { UserAvatar } from '@/components/UserAvatar'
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
    // task.start and task.progress: older entries, from before the stages.
    actions: ['task.create', 'task.update', 'task.reassign', 'task.status', 'task.submit', 'task.complete', 'task.return', 'task.reset', 'task.cancel', 'task.start', 'task.progress'],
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

// The icon and its circle colour on the timeline, one per module, so each module
// is told apart at a glance. (Class names written out in full so Tailwind finds them.)
const MODULE_STYLES = {
  announcements: { icon: Megaphone, color: 'bg-orange-500 dark:bg-orange-600' },
  attendance: { icon: Clock, color: 'bg-sky-600 dark:bg-sky-500' },
  auth: { icon: KeyRound, color: 'bg-blue-600 dark:bg-blue-500' },
  departments: { icon: Building2, color: 'bg-slate-600 dark:bg-slate-500' },
  designations: { icon: Briefcase, color: 'bg-stone-600 dark:bg-stone-500' },
  employees: { icon: Users, color: 'bg-teal-600 dark:bg-teal-500' },
  events: { icon: CalendarDays, color: 'bg-pink-600 dark:bg-pink-500' },
  leave: { icon: CalendarOff, color: 'bg-amber-600 dark:bg-amber-500' },
  profile: { icon: UserRound, color: 'bg-cyan-700 dark:bg-cyan-600' },
  reports: { icon: FileText, color: 'bg-lime-700 dark:bg-lime-600' },
  roles: { icon: ShieldCheck, color: 'bg-violet-600 dark:bg-violet-500' },
  tasks: { icon: ListChecks, color: 'bg-emerald-600 dark:bg-emerald-500' },
  shifts: { icon: CalendarClock, color: 'bg-indigo-600 dark:bg-indigo-500' },
  users: { icon: UserCog, color: 'bg-fuchsia-600 dark:bg-fuchsia-500' },
}
const DEFAULT_MODULE_STYLE = { icon: Activity, color: 'bg-primary' }

// How an action reads: 'danger' (failed, refused or removed something),
// 'success' (created, approved or finished something) or 'info' (a change).
// "deactivate" is checked before "activate", since it ends the same way.
function toneOf(action) {
  if (/(failed|blocked|reject|delete|cancel|deactivate|remove|return)$/.test(action)) {
    return 'danger'
  }
  if (/(create|approve|complete|publish|activate|login|clock_in|upload|submit)$/.test(action)) {
    return 'success'
  }
  return 'info'
}

// Class names per tone (written out in full so Tailwind finds them).
const TONE_BAR = { danger: 'bg-danger', success: 'bg-success', info: 'bg-info' }
const TONE_DOT = { danger: 'border-danger', success: 'border-success', info: 'border-info' }

// Puts a day's entries into runs of the same module by the same person, newest first:
// [{ key, module, actor, logs }]. Each run is one node on the timeline.
function groupByRun(logs) {
  const runs = []
  for (const log of logs) {
    const actorId = log.actor ? log.actor.id : null
    let run = runs[runs.length - 1]
    if (!run || run.module !== log.module || run.actorId !== actorId) {
      run = { key: log.id, module: log.module, actor: log.actor, actorId: actorId, logs: [] }
      runs.push(run)
    }
    run.logs.push(log)
  }
  return runs
}

// The vertical line of the timeline, drawn through the middle of its column.
function Spine({ children, className }) {
  return (
    <div className={'relative flex w-10 shrink-0 justify-center ' + (className || '')}>
      <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-border" aria-hidden="true" />
      {children}
    </div>
  )
}

// One node: the module, who did it and when, with its entries branching off below.
// No person = done by the system (for example a failed login with an unknown email).
function ActivityRun({ run }) {
  const style = MODULE_STYLES[run.module] || DEFAULT_MODULE_STYLE
  const Icon = style.icon
  const first = run.logs[0]

  return (
    <li>
      <div className="flex items-center">
        <time dateTime={first.createdAt} className="hidden w-24 shrink-0 pr-3 text-right text-[13px] text-muted-foreground tabular-nums sm:block">
          {formatTime(first.createdAt)}
        </time>
        <Spine className="py-3">
          <span
            className={'relative flex size-8 items-center justify-center rounded-full text-white shadow-sm ring-4 ring-card ' + style.color}
          >
            <Icon className="size-4" aria-hidden="true" />
          </span>
        </Spine>
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 pl-2">
          <span className="text-sm font-semibold">{moduleLabel(run.module)}</span>
          <span className="flex min-w-0 items-center gap-1.5 text-[13px] text-muted-foreground">
            {run.actor ? <UserAvatar person={run.actor} className="size-5 text-[9px] ring-1" /> : null}
            <span className="truncate" title={run.actor ? run.actor.email : undefined}>
              {run.actor ? fullName(run.actor) : 'System'}
            </span>
          </span>
        </div>
      </div>

      <ul>
        {run.logs.map((log) => (
          <ActivityEntry key={log.id} log={log} />
        ))}
      </ul>
    </li>
  )
}

// One entry branching off the line: a ring in the colour of its outcome, the time,
// and what happened in a box with a coloured bar.
function ActivityEntry({ log }) {
  const tone = toneOf(log.action)
  return (
    <li className="flex">
      <span className="hidden w-24 shrink-0 sm:block" aria-hidden="true" />
      <Spine />
      <div className="flex min-w-0 flex-1 items-start pb-3">
        <span className="mt-2.75 h-px w-3 shrink-0 bg-border sm:w-6" aria-hidden="true" />
        <span className={'mt-1.5 size-2.5 shrink-0 rounded-full border-2 bg-card ' + TONE_DOT[tone]} aria-hidden="true" />
        <div className="flex min-w-0 flex-1 flex-col gap-1 pl-2 sm:flex-row sm:items-start sm:gap-3">
          <time dateTime={log.createdAt} className="shrink-0 pt-0.5 text-[13px] text-muted-foreground tabular-nums sm:w-16">
            {formatTime(log.createdAt)}
          </time>
          <div className="flex min-w-0 flex-1 gap-3 rounded-md bg-muted/50 px-3 py-2.5">
            <span className={'w-0.75 shrink-0 self-stretch rounded-full ' + TONE_BAR[tone]} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm wrap-break-word">{log.description || activityLabel(log.action)}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{activityLabel(log.action)}</p>
            </div>
          </div>
        </div>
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
              {groupByDay(logs.data.items).map((group) => (
                <section key={group.day} className="border-b last:border-b-0">
                  <h2 className="border-b bg-muted/40 px-4 py-2 text-[13px] font-medium sm:px-5">{dayHeading(group.day)}</h2>
                  <ul className="px-2 py-2 sm:px-5">
                    {groupByRun(group.logs).map((run) => (
                      <ActivityRun key={run.key} run={run} />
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
