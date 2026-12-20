// The sidebar menu: which items exist and who may see them.
//
// Every item has a label, an icon and one or more pages. An item with more than
// one page (for example "My Pay") shows its pages as tabs at the top of the page
// (src/layouts/RelatedTabs.jsx). Every page keeps its own address.
//
// Each page names the backend permission it needs. The route itself is guarded
// with the same key (src/routes/router.jsx), and the backend checks again.
// Extra rules on an item or a page (all optional):
//   roleKeys        only these roles
//   scopes          only these data scopes: "all" (Super Admin, HR),
//                   "department" (Department Head), "self" (Employee)
//   superAdminOnly  only the Super Admin
//   notSuperAdmin   everyone except the Super Admin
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
  HandCoinsIcon,
  HistoryIcon,
  InboxIcon,
  LayoutDashboardIcon,
  ListTodoIcon,
  MegaphoneIcon,
  MessageSquareWarningIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UsersIcon,
  WalletIcon,
} from 'lucide-react'
import { dataScope } from '@/lib/permissions'

const SCHEDULE_PAGE = { to: '/schedule', label: 'My Schedule', permission: 'roster:view' }
const HOLIDAYS_PAGE = { to: '/holidays', label: 'Holidays', permission: 'leave:request' }

// Everyone's own things. The order matters: after login, users land on the
// first page they may open.
const MY_WORK_ITEMS = [
  { label: 'Dashboard', icon: LayoutDashboardIcon, pages: [{ to: '/dashboard', permission: 'dashboard:view' }] },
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
      // HR opens the roster with "Shifts" below.
      { to: '/shifts', label: 'My Roster', permission: 'roster:view', scopes: ['self', 'department'] },
      HOLIDAYS_PAGE,
    ],
  },
  // The Super Admin normally has no work schedule, so the holidays come first.
  { label: 'Calendar', icon: CalendarRangeIcon, superAdminOnly: true, pages: [HOLIDAYS_PAGE, SCHEDULE_PAGE] },
  {
    label: 'My Pay',
    icon: WalletIcon,
    // Everyone with an employee record (the Super Admin has none).
    roleKeys: ['employee', 'department_head', 'hr'],
    pages: [
      { to: '/my-payslips', label: 'Payslips', permission: 'profile:view' },
      { to: '/my-salary', label: 'My Salary', permission: 'profile:view' },
    ],
  },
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
  { label: 'AI Work Coordinator', icon: SparklesIcon, pages: [{ to: '/ai-work-coordinator', permission: 'dashboard:view' }] },
]

// Managing other people. A Department Head sees this group as "My Department".
const COMPANY_ITEMS = [
  { label: 'My Team', icon: UsersIcon, scopes: ['department'], pages: [{ to: '/employees', permission: 'employees:view' }] },
  { label: 'Team Attendance', icon: ClipboardCheckIcon, scopes: ['department'], pages: [{ to: '/attendance', permission: 'attendance:view' }] },
  { label: 'Team Leave', icon: InboxIcon, scopes: ['department'], pages: [{ to: '/leave', permission: 'leave:view' }] },
  { label: 'Team Roster', icon: Clock3Icon, scopes: ['department'], pages: [{ to: '/team-roster', permission: 'roster:view' }] },
  { label: 'Team Tasks', icon: ClipboardListIcon, roleKeys: ['department_head'], pages: [{ to: '/tasks', permission: 'dashboard:view' }] },
  { label: 'People', icon: UsersIcon, scopes: ['all', 'self'], pages: [{ to: '/employees', permission: 'employees:view' }] },
  { label: 'Attendance', icon: CalendarClockIcon, scopes: ['all'], pages: [{ to: '/attendance', permission: 'attendance:view' }] },
  { label: 'Leave', icon: CalendarDaysIcon, scopes: ['all'], pages: [{ to: '/leave', permission: 'leave:view' }] },
  { label: 'Shifts', icon: Clock3Icon, scopes: ['all'], pages: [{ to: '/shifts', permission: 'roster:view' }] },
  { label: 'Task Management', icon: ClipboardListIcon, roleKeys: ['super_admin', 'hr'], pages: [{ to: '/tasks', permission: 'dashboard:view' }] },
  {
    label: 'Payroll',
    icon: HandCoinsIcon,
    roleKeys: ['super_admin', 'hr'],
    pages: [
      { to: '/payroll', label: 'Monthly payroll', permission: 'payroll:view' },
      { to: '/salaries', label: 'Salaries', permission: 'payroll:view' },
    ],
  },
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
function passesRules(user, entry) {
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
  return true
}

// The items this user may see, each with only the pages they may open.
function visibleItems(user, items) {
  const result = []
  for (const item of items) {
    if (passesRules(user, item)) {
      const pages = item.pages.filter((page) => user.permissions.includes(page.permission) && passesRules(user, page))
      if (pages.length > 0) {
        result.push({ label: item.label, icon: item.icon, pages: pages })
      }
    }
  }
  return result
}

// The sidebar groups this user may see: [{ title, items: [{ label, icon, pages }] }]
export function visibleNavigation(user) {
  if (!user || !user.permissions) {
    return []
  }
  let companyTitle = 'Company'
  if (dataScope(user) === 'department') {
    companyTitle = 'My Department'
  }
  const sections = [
    { title: 'My Work', items: visibleItems(user, MY_WORK_ITEMS) },
    { title: companyTitle, items: visibleItems(user, COMPANY_ITEMS) },
  ]
  return sections.filter((section) => section.items.length > 0)
}

// true on the page itself and on its detail pages:
// "/payroll" is also active on "/payroll/123".
export function isItemActive(item, pathname) {
  return item.pages.some((page) => pathname === page.to || pathname.startsWith(page.to + '/'))
}

// Where the user is now: { sectionTitle, item }, or null for a page that is not
// in the menu (for example My Personnel Information).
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
