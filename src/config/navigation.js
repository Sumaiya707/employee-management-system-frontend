// The sidebar menu: which items exist, who may see them, and the pages each
// item opens in its sidebar dropdown.
//
// Every item has a label, an icon and one or more pages. An item with more than
// one page (for example "Leave": To decide, All requests, My leave) shows those
// pages as a dropdown under the item in the sidebar. Every page keeps its own
// address (a view such as /leave?view=history is a page too).
//
// Each page names the backend permission it needs. The route itself is guarded
// with the same key (src/routes/router.jsx), and the backend checks again.
// Extra rules on an item or a page (all optional):
//   roleKeys           only these roles
//   scopes             only these data scopes: "all" (Super Admin, HR),
//                      "department" (Department Head), "self" (Employee)
//   superAdminOnly     only the Super Admin
//   notSuperAdmin      everyone except the Super Admin
//   requiresEmployee   only when the account has an employee record
//   allPermissions     every listed permission is needed
//   anyPermissions     at least one listed permission is needed
import {
  BotIcon,
  Building2Icon,
  CalendarClockIcon,
  CalendarCogIcon,
  CalendarDaysIcon,
  CalendarRangeIcon,
  ClipboardCheckIcon,
  ClipboardListIcon,
  Clock3Icon,
  HistoryIcon,
  IdCardIcon,
  InboxIcon,
  LayoutDashboardIcon,
  ListTodoIcon,
  MegaphoneIcon,
  MessageSquareWarningIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UsersIcon,
} from 'lucide-react'
import { dataScope } from '@/lib/permissions'

const SCHEDULE_PAGE = { to: '/schedule', label: 'My Schedule', permission: 'roster:view' }
const HOLIDAYS_PAGE = { to: '/holidays', label: 'Holidays', permission: 'leave:request' }
const MY_ROSTER_PAGE = { to: '/shifts', label: 'My Roster', permission: 'roster:view', scopes: ['self', 'department'] }

// The views of Attendance (chosen from the sidebar; kept in ?view=).
const ATTENDANCE_DAILY_PAGE = { to: '/attendance?view=daily', label: 'Daily status', permission: 'attendance:view' }
const ATTENDANCE_RECORDS_PAGE = { to: '/attendance?view=records', label: 'Records and history', permission: 'attendance:view' }
const ATTENDANCE_MINE_PAGE = { to: '/attendance?view=mine', label: 'My attendance', permission: 'attendance:view', requiresEmployee: true }

// The views of Leave (chosen from the sidebar; kept in ?view=).
const LEAVE_INBOX_PAGE = { to: '/leave?view=inbox', label: 'To decide', allPermissions: ['leave:view', 'leave:approve'] }
const LEAVE_HISTORY_PAGE = { to: '/leave?view=history', label: 'All requests', permission: 'leave:view' }
const LEAVE_MINE_PAGE = { to: '/leave?view=mine', label: 'My leave', permission: 'leave:view', requiresEmployee: true }

// The views of Shifts for HR / Super Admin (chosen from the sidebar; kept in ?view=).
const SHIFTS_WEEK_PAGE = { to: '/shifts?view=week', label: 'Week roster', permission: 'roster:view' }
const SHIFTS_ENTRIES_PAGE = { to: '/shifts?view=entries', label: 'Roster entries', permission: 'roster:view' }
const SHIFTS_TYPES_PAGE = { to: '/shifts?view=types', label: 'Shift types', permission: 'roster:view' }
const SHIFTS_MINE_PAGE = { to: '/shifts?view=mine', label: 'My roster', permission: 'roster:view', requiresEmployee: true }

// Everyone's own things. The order matters: after login, users land on the
// first page they may open.
const MY_WORK_ITEMS = [
  { label: 'Dashboard', icon: LayoutDashboardIcon, pages: [{ to: '/dashboard', permission: 'dashboard:view' }] },
  // My Personnel Information: details, documents and account (tabs moved here).
  {
    label: 'My Personnel Information',
    icon: IdCardIcon,
    pages: [
      { to: '/profile', label: 'My details', permission: 'profile:view', requiresEmployee: true },
      { to: '/profile?view=documents', label: 'Documents', permission: 'profile:view', requiresEmployee: true },
      { to: '/profile?view=account', label: 'Account & password', permission: 'profile:view' },
    ],
  },
  // HR finds their own records inside Attendance and Leave below.
  { label: 'My Attendance', icon: CalendarClockIcon, scopes: ['self'], pages: [{ to: '/attendance', permission: 'attendance:view' }] },
  { label: 'My Leave', icon: CalendarDaysIcon, scopes: ['self'], pages: [{ to: '/leave', permission: 'leave:view' }] },
  // A Department Head has own pages for this: /attendance and /leave are the team's.
  { label: 'My Attendance', icon: CalendarClockIcon, scopes: ['department'], pages: [{ to: '/my-attendance', permission: 'attendance:view' }] },
  { label: 'My Leave', icon: CalendarDaysIcon, scopes: ['department'], pages: [{ to: '/my-leave', permission: 'leave:view' }] },
  // Tasks assigned to me. A Department Head's /tasks is the team's, so theirs is /my-tasks.
  { label: 'My Tasks', icon: ListTodoIcon, roleKeys: ['employee'], pages: [{ to: '/tasks', permission: 'dashboard:view' }] },
  { label: 'My Tasks', icon: ListTodoIcon, roleKeys: ['department_head'], pages: [{ to: '/my-tasks', permission: 'dashboard:view' }] },
  {
    label: 'My Calendar',
    icon: CalendarRangeIcon,
    notSuperAdmin: true,
    pages: [
      SCHEDULE_PAGE,
      MY_ROSTER_PAGE,
      HOLIDAYS_PAGE,
    ],
  },
  // The Super Admin normally has no work schedule, so the holidays come first.
  { label: 'Calendar', icon: CalendarRangeIcon, superAdminOnly: true, pages: [HOLIDAYS_PAGE, SCHEDULE_PAGE] },
  {
    label: 'News & Events',
    icon: MegaphoneIcon,
    pages: [
      { to: '/announcements', label: 'Announcements', permission: 'dashboard:view' },
      { to: '/events', label: 'Company Events', permission: 'dashboard:view' },
    ],
  },
  // Employees and Department Heads report a concern; HR handles all of them below.
  { label: 'My Reports', icon: MessageSquareWarningIcon, roleKeys: ['employee', 'department_head'], pages: [{ to: '/my-reports', permission: 'dashboard:view' }] },
  { label: 'AI Assistant', icon: BotIcon, pages: [{ to: '/assistant', permission: 'dashboard:view' }] },
  // AI Work Coordinator: Needs Attention has verified problems and pending requests;
  // My Work has the person's own attendance and leave.
  {
    label: 'AI Work Coordinator',
    icon: SparklesIcon,
    pages: [
      { to: '/ai-work-coordinator?tab=needs-attention', label: 'Needs Attention', permission: 'dashboard:view', scopes: ['all', 'department'] },
      {
        to: '/ai-work-coordinator?tab=my-work',
        label: 'My Work',
        permission: 'dashboard:view',
        notSuperAdmin: true,
        requiresEmployee: true,
        anyPermissions: ['attendance:clock', 'leave:view'],
      },
    ],
  },
]

// Managing other people. A Department Head sees this group as "My Department".
const COMPANY_ITEMS = [
  { label: 'My Team', icon: UsersIcon, scopes: ['department'], pages: [{ to: '/employees', permission: 'employees:view' }] },
  {
    label: 'Team Attendance',
    icon: ClipboardCheckIcon,
    scopes: ['department'],
    pages: [ATTENDANCE_DAILY_PAGE, ATTENDANCE_RECORDS_PAGE],
  },
  {
    label: 'Team Leave',
    icon: InboxIcon,
    scopes: ['department'],
    pages: [LEAVE_INBOX_PAGE, LEAVE_HISTORY_PAGE],
  },
  { label: 'Team Roster', icon: Clock3Icon, scopes: ['department'], pages: [{ to: '/team-roster', permission: 'roster:view' }] },
  { label: 'Team Tasks', icon: ClipboardListIcon, roleKeys: ['department_head'], pages: [{ to: '/tasks', permission: 'dashboard:view' }] },
  { label: 'People', icon: UsersIcon, scopes: ['all', 'self'], pages: [{ to: '/employees', permission: 'employees:view' }] },
  {
    label: 'Attendance',
    icon: CalendarClockIcon,
    scopes: ['all'],
    pages: [ATTENDANCE_DAILY_PAGE, ATTENDANCE_RECORDS_PAGE, ATTENDANCE_MINE_PAGE],
  },
  {
    label: 'Leave',
    icon: CalendarDaysIcon,
    scopes: ['all'],
    pages: [LEAVE_INBOX_PAGE, LEAVE_HISTORY_PAGE, LEAVE_MINE_PAGE],
  },
  {
    label: 'Shifts',
    icon: Clock3Icon,
    scopes: ['all'],
    pages: [SHIFTS_WEEK_PAGE, SHIFTS_ENTRIES_PAGE, SHIFTS_TYPES_PAGE, SHIFTS_MINE_PAGE],
  },
  { label: 'Task Management', icon: ClipboardListIcon, roleKeys: ['super_admin', 'hr'], pages: [{ to: '/tasks', permission: 'dashboard:view' }] },
  {
    label: 'Organisation',
    icon: Building2Icon,
    roleKeys: ['super_admin', 'hr'],
    pages: [
      { to: '/departments', label: 'Departments', permission: 'departments:view' },
      { to: '/designations', label: 'Designations', permission: 'designations:view' },
    ],
  },
  { label: 'Workplace Reports', icon: ShieldAlertIcon, roleKeys: ['hr'], pages: [{ to: '/workplace-reports', permission: 'dashboard:view' }] },
  {
    label: 'Calendar & Leave Rules',
    icon: CalendarCogIcon,
    pages: [
      { to: '/work-calendar', label: 'Work Calendar', permission: 'leave:manage' },
      { to: '/leave-types', label: 'Leave Types', permission: 'leave:manage', superAdminOnly: true },
    ],
  },
  { label: 'Roles & Permissions', icon: ShieldCheckIcon, pages: [{ to: '/roles', permission: 'roles:view' }] },
  { label: 'Activity Log', icon: HistoryIcon, pages: [{ to: '/activity', permission: 'activity:view' }] },
]

// Checks the optional rules of an item or a page (see the top of this file).
// hasEmployee: true = the account has an employee record, false = it does not,
// undefined = not checked yet (pages needing a record stay visible meanwhile).
function passesRules(user, entry, hasEmployee) {
  const role = user.role || {}
  if (entry.superAdminOnly && !role.isSuperAdmin) {
    return false
  }
  if (entry.notSuperAdmin && role.isSuperAdmin) {
    return false
  }
  if (entry.roleKeys && !entry.roleKeys.includes(role.key)) {
    return false
  }
  if (entry.scopes && !entry.scopes.includes(dataScope(user))) {
    return false
  }
  if (entry.requiresEmployee && hasEmployee === false) {
    return false
  }
  return true
}

// Checks a page's rules and permissions.
function canOpenPage(user, page, hasEmployee) {
  if (!passesRules(user, page, hasEmployee)) {
    return false
  }
  const permissions = user.permissions || []
  if (page.permission && !permissions.includes(page.permission)) {
    return false
  }
  if (page.allPermissions && !page.allPermissions.every((key) => permissions.includes(key))) {
    return false
  }
  if (page.anyPermissions && !page.anyPermissions.some((key) => permissions.includes(key))) {
    return false
  }
  return true
}

// The items this user may see, each with only the pages they may open.
function visibleItems(user, items, hasEmployee) {
  const result = []
  for (const item of items) {
    if (passesRules(user, item, hasEmployee)) {
      const pages = item.pages.filter((page) => canOpenPage(user, page, hasEmployee))
      if (pages.length > 0) {
        result.push({ label: item.label, icon: item.icon, pages: pages })
      }
    }
  }
  return result
}

// The sidebar groups this user may see: [{ title, items: [{ label, icon, pages }] }]
export function visibleNavigation(user, hasEmployee) {
  if (!user || !user.permissions) {
    return []
  }
  let companyTitle = 'Company'
  if (dataScope(user) === 'department') {
    companyTitle = 'My Department'
  }
  const sections = [
    { title: 'My Work', items: visibleItems(user, MY_WORK_ITEMS, hasEmployee) },
    { title: companyTitle, items: visibleItems(user, COMPANY_ITEMS, hasEmployee) },
  ]
  return sections.filter((section) => section.items.length > 0)
}

// "to" may carry a view in the query string, e.g. /leave?view=history.
function splitTo(to) {
  const index = to.indexOf('?')
  if (index === -1) {
    return { path: to, query: null }
  }
  return { path: to.slice(0, index), query: new URLSearchParams(to.slice(index + 1)) }
}

function pathMatches(path, pathname) {
  return pathname === path || pathname.startsWith(path + '/')
}

// true on the page itself and on its detail pages:
// "/tasks" is also active on any nested path under it.
export function isItemActive(item, pathname) {
  return item.pages.some((page) => pathMatches(splitTo(page.to).path, pathname))
}

// The page of an item that matches the current address. Query views (for example
// ?view=history) win over a plain path; with no query the first page is the default.
export function findActivePage(item, pathname, searchParams) {
  const candidates = item.pages.filter((page) => pathMatches(splitTo(page.to).path, pathname))
  if (candidates.length === 0) {
    return null
  }
  let best = null
  let bestScore = -1
  for (const page of candidates) {
    const { query } = splitTo(page.to)
    if (!query) {
      if (bestScore < 0) {
        best = page
        bestScore = 0
      }
      continue
    }
    let matches = true
    let score = 0
    for (const [key, value] of query) {
      if (searchParams.get(key) !== value) {
        matches = false
        break
      }
      score += 1
    }
    if (matches && score > bestScore) {
      best = page
      bestScore = score
    }
  }
  return best || candidates[0]
}

// Where the user is now: { sectionTitle, item }, or null for a page that is not
// in the menu (for example an employee detail page).
export function findCurrentItem(user, pathname) {
  for (const section of visibleNavigation(user)) {
    for (const item of section.items) {
      if (isItemActive(item, pathname)) {
        return { sectionTitle: section.title, item: item }
      }
    }
  }
  return null
}

// The pages with the user's OWN attendance and leave. For a Department Head
// /attendance and /leave are the team's pages.
export function myAttendancePath(user) {
  return dataScope(user) === 'department' ? '/my-attendance' : '/attendance'
}

export function myLeavePath(user) {
  return dataScope(user) === 'department' ? '/my-leave' : '/leave'
}

// Where to send a user after login: the dashboard, or the first page they may open.
export function homePathFor(user) {
  const sections = visibleNavigation(user)
  if (sections.length > 0) {
    return sections[0].items[0].pages[0].to
  }
  if (user && user.permissions && user.permissions.includes('profile:view')) {
    return '/profile'
  }
  return '/no-access'
}
