// Main purpose: Builds permission-aware shortcut buttons for the dashboard header.
// Quick actions in the welcome band: 2 to 4 links to the pages where work is done.
// Nothing is done on the dashboard itself; each button only opens a page.
//
// Each action appears only when the user may open that page: it checks the same
// permission as the sidebar and the route (src/config/navigation.js, routes/router.jsx).
// The first action is the main one (petrol); the others are outline buttons.
// Compact smaller buttons that wrap in one row, right-aligned from 768px.
import {
  CalendarRangeIcon,
  ClipboardCheckIcon,
  InboxIcon,
  ListTodoIcon,
  PlusIcon,
  UserPlusIcon,
} from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { myLeavePath } from '@/config/navigation'
import { useSession } from '@/features/auth/useSession'
import { dataScope } from '@/lib/permissions'

// The list of actions for this user: [{ to, label, icon }].
// data = the GET /api/dashboard answer; its "layout" and the user's role tell the role.
function buildActions(data, user, can) {
  const actions = []
  // Adds one action, only when "allowed" is true.
  function add(allowed, to, label, icon) {
    if (allowed) {
      actions.push({ to: to, label: label, icon: icon })
    }
  }

  // Requesting leave needs an employee record (the same rule as the "Request leave" button).
  const canRequestLeave = can('leave:request') && data.me.employee !== null

  if (data.layout === 'admin') {
    // Super Admin
    add(can('leave:view'), '/leave?view=history&status=pending', 'Review leave', InboxIcon)
    add(can('employees:create'), '/employees/new', 'Add employee', UserPlusIcon)
  } else if (data.layout === 'organisation') {
    // HR
    add(can('employees:create'), '/employees/new', 'Add employee', UserPlusIcon)
    add(can('leave:view'), '/leave?view=history&status=pending', 'Review leave', InboxIcon)
    add(can('attendance:view'), '/attendance?view=records', 'Attendance', ClipboardCheckIcon)
  } else if (dataScope(user) === 'department') {
    // Department Head: personal self-service and Team Tasks.
    add(canRequestLeave, myLeavePath(user) + '?new=1', 'Request leave', PlusIcon)
    add(can('dashboard:view'), '/tasks', 'Team tasks', ListTodoIcon)
    add(can('roster:view'), '/schedule', 'My schedule', CalendarRangeIcon)
  } else {
    // Employee
    add(canRequestLeave, myLeavePath(user) + '?new=1', 'Request leave', PlusIcon)
    add(can('dashboard:view'), '/tasks', 'My tasks', ListTodoIcon)
    add(can('roster:view'), '/schedule', 'My schedule', CalendarRangeIcon)
  }
  return actions
}

export function QuickActions({ data }) {
  const { user, can } = useSession()
  const actions = buildActions(data, user, can)
  // Hide the quick actions when the user has no available links.
  if (actions.length === 0) {
    return null
  }

  return (
    <nav aria-label="Quick actions" className="flex flex-wrap items-center gap-2 md:justify-end">
      {/* The first action is highlighted; the others use outline buttons. */}
      {actions.map((action, index) => (
        <Button
          key={action.to}
          asChild
          variant={index === 0 ? 'accent' : 'outline'}
          size="sm"
          className={
            index === 0
              ? 'bg-[#C2FF3D] text-[#050505] hover:bg-[#B4F023] dark:bg-[#c2ec74] dark:text-[#10200c] dark:hover:bg-[#cff288]'
              : undefined
          }
        >
          <Link to={action.to}>
            <action.icon aria-hidden="true" />
            {action.label}
          </Link>
        </Button>
      ))}
    </nav>
  )
}
