// The pages that exist in the app, each with the backend permission it needs.
// The sidebar shows an item only if GET /api/auth/me returned that permission,
// and the route itself is guarded with the same key (src/routes/router.jsx).
//
// Only implemented pages are listed. Backend permissions without an API yet
// (reports) have no page.
import {
  BotIcon,
  BriefcaseBusinessIcon,
  Building2Icon,
  CalendarClockIcon,
  CalendarCogIcon,
  CalendarDaysIcon,
  CalendarHeartIcon,
  CalendarRangeIcon,
  Clock3Icon,
  HistoryIcon,
  IdCardIcon,
  ListChecksIcon,
  LayoutDashboardIcon,
  MegaphoneIcon,
  MessageSquareWarningIcon,
  PartyPopperIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  UsersIcon,
} from 'lucide-react'

export const NAV_SECTIONS = [
  {
    title: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboardIcon, permission: 'dashboard:view' },
      { to: '/profile', label: 'My Personnel Information', icon: IdCardIcon, permission: 'profile:view' },
      // Everyone: Employees read live announcements; HR and Super Admin also manage them.
      { to: '/announcements', label: 'Announcements', icon: MegaphoneIcon, permission: 'dashboard:view' },
      // Everyone: Employees view events and register; HR and Super Admin also manage them.
      { to: '/events', label: 'Company Events', icon: PartyPopperIcon, permission: 'dashboard:view' },
      // Everyone: the AI Assistant answers from the user's own permitted PeopleDesk data (read-only).
      { to: '/assistant', label: 'AI Assistant', icon: BotIcon, permission: 'dashboard:view' },
    ],
  },
  {
    title: 'Workplace',
    items: [
      // Employee Records: every employee's record, personal information and documents (HR, Super Admin).
      { to: '/employees', label: 'Employee Records', icon: UsersIcon, permission: 'employees:view' },
      // Labels change with the data scope: "self" users only see their own records.
      { to: '/attendance', label: 'Attendance', selfLabel: 'My Attendance', icon: CalendarClockIcon, permission: 'attendance:view' },
      { to: '/leave', label: 'Leave Requests', selfLabel: 'My Leave', icon: CalendarDaysIcon, permission: 'leave:view' },
      // Read-only view of the Work Calendar holidays (the same permission that reads it).
      { to: '/holidays', label: 'Holiday Calendar', icon: CalendarHeartIcon, permission: 'leave:request' },
      // HR / Super Admin: shifts and the roster; Employees: their own roster.
      { to: '/shifts', label: 'Shifts', selfLabel: 'My Roster', icon: Clock3Icon, permission: 'roster:view' },
      // Everyone with roster:view: their OWN shifts, days off, holidays and leave as a calendar.
      { to: '/schedule', label: 'My Schedule', icon: CalendarRangeIcon, permission: 'roster:view' },
      // Workplace concerns: only Employees report, only HR manages (roleKey).
      { to: '/my-reports', label: 'My Reports', icon: MessageSquareWarningIcon, permission: 'dashboard:view', roleKey: 'employee' },
      { to: '/workplace-reports', label: 'Workplace Reports', icon: ShieldAlertIcon, permission: 'dashboard:view', roleKey: 'hr' },
    ],
  },
  {
    title: 'Organisation',
    items: [
      { to: '/departments', label: 'Departments', icon: Building2Icon, permission: 'departments:view' },
      { to: '/designations', label: 'Designations', icon: BriefcaseBusinessIcon, permission: 'designations:view' },
    ],
  },
  {
    // Leave policy. Leave Types: only the Super Admin (superAdminOnly), the same rule
    // as the backend (middlewares/requireSuperAdmin.js).
    // Work Calendar: HR and the Super Admin (leave:manage) manage the holidays;
    // only the Super Admin changes the weekend days (checked on the page and the backend).
    title: 'Leave Setup',
    items: [
      { to: '/leave-types', label: 'Leave Types', icon: ListChecksIcon, permission: 'leave:manage', superAdminOnly: true },
      { to: '/work-calendar', label: 'Work Calendar', icon: CalendarCogIcon, permission: 'leave:manage' },
    ],
  },
  {
    title: 'Administration',
    items: [
      // There is no User Accounts page: every workforce member (Employee or HR) and
      // their login account is created and managed on the Employees page.
      { to: '/roles', label: 'Roles & Permissions', icon: ShieldCheckIcon, permission: 'roles:view' },
      // Super Admin always; HR only after the Super Admin gives the HR role activity:view.
      { to: '/activity', label: 'Activity Log', icon: HistoryIcon, permission: 'activity:view' },
    ],
  },
]

// true if this user may open this page: they need its permission, and a
// superAdminOnly page is only for the Super Admin.
function canOpenItem(user, item) {
  if (!user || !user.permissions) {
    return false
  }
  if (!user.permissions.includes(item.permission)) {
    return false
  }
  let isSuperAdmin = false
  if (user.role && user.role.isSuperAdmin) {
    isSuperAdmin = true
  }
  if (item.superAdminOnly && !isSuperAdmin) {
    return false
  }
  // Show role-specific pages only to that role
  if (item.roleKey && (!user.role || user.role.key !== item.roleKey)) {
    return false
  }
  return true
}

// The sections and items this user may see.
// - An item is shown only if the user may open it (canOpenItem).
// - A section is shown only if at least one of its items is shown.
export function visibleNavigation(user, scope) {
  const visibleSections = []

  for (const section of NAV_SECTIONS) {
    const visibleItems = []

    for (const item of section.items) {
      if (canOpenItem(user, item)) {
        // "self" users (Employee) see e.g. "My Attendance" instead of "Attendance".
        let label = item.label
        if (scope === 'self' && item.selfLabel) {
          label = item.selfLabel
        }
        visibleItems.push({ to: item.to, label: label, icon: item.icon, permission: item.permission })
      }
    }

    if (visibleItems.length > 0) {
      visibleSections.push({ title: section.title, items: visibleItems })
    }
  }

  return visibleSections
}

// Where to send a user after login: the dashboard, or the first page they may open.
export function homePathFor(user) {
  for (const section of NAV_SECTIONS) {
    for (const item of section.items) {
      if (canOpenItem(user, item)) {
        return item.to
      }
    }
  }
  return '/no-access'
}
