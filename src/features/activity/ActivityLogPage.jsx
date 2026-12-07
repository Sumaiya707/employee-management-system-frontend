// Activity Log page (GET /api/activity). Read-only: entries are never edited or deleted.
// Super Admin and HR (scope "all") see everyone's entries; a user with scope "self"
// sees only their own, so the Person search is hidden for them.
import { useState } from 'react'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/ListToolbar'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableCellNote, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useSession } from '@/features/auth/useSession'
import { useListParams } from '@/hooks/useListParams'
import { activityLabel, formatDateTime, fullName } from '@/lib/format'
import { useListActivityLogsQuery } from './activityApi'

const DEFAULTS = { search: '', module: '', action: '', from: '', to: '' }

// The modules that write log entries, with the actions each one logs
// (the same names the backend services use when they call logActivity).
const MODULES = [
  { value: 'announcements', label: 'Announcements', actions: ['announcement.create', 'announcement.update', 'announcement.publish', 'announcement.delete'] },
  { value: 'attendance', label: 'Attendance', actions: ['attendance.clock_in', 'attendance.clock_out', 'attendance.correct'] },
  { value: 'auth', label: 'Auth', actions: ['auth.login', 'auth.login_failed', 'auth.login_blocked', 'auth.logout', 'auth.password_change'] },
  { value: 'departments', label: 'Departments', actions: ['department.create', 'department.update', 'department.activate', 'department.deactivate'] },
  { value: 'designations', label: 'Designations', actions: ['designation.create', 'designation.update', 'designation.activate', 'designation.deactivate'] },
  {
    value: 'employees',
    label: 'Employees',
    actions: ['employee.create', 'employee.update', 'employee.password_reset', 'employee_document.upload', 'employee_document.delete'],
  },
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
  { value: 'profile', label: 'Profile', actions: ['profile.update', 'profile.photo_update'] },
  { value: 'reports', label: 'Reports', actions: ['report.export'] },
  { value: 'roles', label: 'Roles', actions: ['role.create', 'role.update', 'role.activate', 'role.deactivate', 'user.permissions_update'] },
  {
    value: 'shifts',
    label: 'Shifts',
    actions: ['shift.create', 'shift.update', 'shift.activate', 'shift.deactivate', 'roster.create', 'roster.update', 'roster.delete'],
  },
  { value: 'users', label: 'Users', actions: ['user.create', 'user.update', 'user.role_change', 'user.password_reset'] },
]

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
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  {/* Below 1024px Date & time, Module and Action move under the person. */}
                  <TableHead className="hidden lg:table-cell">Date &amp; time</TableHead>
                  <TableHead>Done by</TableHead>
                  <TableHead className="hidden lg:table-cell">Module</TableHead>
                  <TableHead className="hidden lg:table-cell">Action</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className={logs.isFetching ? 'opacity-60' : undefined}>
                {logs.data.items.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="hidden lg:table-cell whitespace-nowrap tabular-nums">{formatDateTime(log.createdAt)}</TableCell>
                    <TableCell>
                      {/* No person = done by the system (for example a failed login with an unknown email). */}
                      {log.actor ? (
                        <>
                          <span className="font-medium">{fullName(log.actor)}</span>
                          <span className="block text-xs text-muted-foreground">{log.actor.email}</span>
                        </>
                      ) : (
                        <span className="text-muted-foreground">System</span>
                      )}
                      {/* Phones and tablets: date and time, module and action. */}
                      <TableCellNote>
                        {formatDateTime(log.createdAt) + ' · '}
                        <span className="capitalize">{log.module}</span>
                        {' · ' + activityLabel(log.action)}
                      </TableCellNote>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell capitalize">{log.module}</TableCell>
                    <TableCell className="hidden lg:table-cell whitespace-nowrap">{activityLabel(log.action)}</TableCell>
                    <TableCell className="max-w-md whitespace-normal text-muted-foreground">{log.description}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination meta={logs.data.meta} onPageChange={(page) => setParam('page', page)} isFetching={logs.isFetching} />
          </div>
        ) : null}
      </Card>
    </>
  )
}
