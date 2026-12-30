
// Sidebar menu items এবং তাদের permission rules define করা হয়।

import {
  BotIcon,
  Building2Icon,
  CalendarClockIcon,
  CalendarCogIcon,
  CalendarDaysIcon,
  CalendarRangeIcon,
  ClipboardListIcon,
  Clock3Icon,
  HistoryIcon,
  IdCardIcon,
  LayoutDashboardIcon,
  ListTodoIcon,
  ShieldCheckIcon,
  UsersIcon,
} from 'lucide-react'
import { dataScope } from '@/lib/permissions'

// Reusable menu pages।
const SCHEDULE_PAGE = { to: '/schedule', label: 'My Schedule', permission: 'roster:view' }
const HOLIDAYS_PAGE = { to: '/holidays', label: 'Holidays', permission: 'leave:request' }

// Attendance-এর আলাদা dropdown pages।
const ATTENDANCE_RECORDS_PAGE = { to: '/attendance?view=records', label: 'Attendance History', permission: 'attendance:view' }
const ATTENDANCE_MINE_PAGE = { to: '/attendance?view=mine', label: 'My Attendance', permission: 'attendance:view', requiresEmployee: true, notSuperAdmin: true }

// Leave-এর আলাদা dropdown pages।
const LEAVE_HISTORY_PAGE = { to: '/leave?view=history', label: 'All requests', permission: 'leave:view' }
const LEAVE_MINE_PAGE = { to: '/leave?view=mine', label: 'My leave', permission: 'leave:view', requiresEmployee: true }

// Shifts-এর dropdown pages।
const SHIFTS_WEEK_PAGE = { to: '/shifts?view=week', label: 'Week roster', permission: 'roster:view' }
const SHIFTS_TYPES_PAGE = { to: '/shifts?view=types', label: 'Shift types', permission: 'roster:view' }

// নিজের কাজের menu items।
const MY_WORK_ITEMS = [
  { label: 'Dashboard', icon: LayoutDashboardIcon, pages: [{ to: '/dashboard', permission: 'dashboard:view' }] },
  {
    label: 'My Personnel Information',
    icon: IdCardIcon,
    pages: [{ to: '/profile', permission: 'profile:view' }],
  },
  { label: 'My Attendance', icon: CalendarClockIcon, scopes: ['self'], pages: [{ to: '/attendance', permission: 'attendance:view' }] },
  { label: 'My Leave', icon: CalendarDaysIcon, scopes: ['self'], pages: [{ to: '/leave', permission: 'leave:view' }] },
  { label: 'My Attendance', icon: CalendarClockIcon, scopes: ['department'], pages: [{ to: '/my-attendance', permission: 'attendance:view' }] },
  { label: 'My Leave', icon: CalendarDaysIcon, scopes: ['department'], pages: [{ to: '/my-leave', permission: 'leave:view' }] },
  { label: 'My Tasks', icon: ListTodoIcon, roleKeys: ['employee'], pages: [{ to: '/tasks', permission: 'dashboard:view' }] },
  { label: 'My Tasks', icon: ListTodoIcon, roleKeys: ['department_head'], pages: [{ to: '/my-tasks', permission: 'dashboard:view' }] },
  {
    label: 'My Calendar',
    icon: CalendarRangeIcon,
    notSuperAdmin: true,
    pages: [
      SCHEDULE_PAGE,
      HOLIDAYS_PAGE,
    ],
  },
  { label: 'Calendar', icon: CalendarRangeIcon, superAdminOnly: true, pages: [HOLIDAYS_PAGE] },
  { label: 'AI Assistant', icon: BotIcon, pages: [{ to: '/assistant', permission: 'dashboard:view' }] },
]

// অন্যদের manage করার menu items।
const COMPANY_ITEMS = [
  { label: 'Team Tasks', icon: ClipboardListIcon, roleKeys: ['department_head'], pages: [{ to: '/tasks', permission: 'dashboard:view' }] },
  { label: 'People', icon: UsersIcon, scopes: ['all'], pages: [{ to: '/employees', permission: 'employees:view' }] },
  {
    label: 'Attendance',
    icon: CalendarClockIcon,
    roleKeys: ['hr'],
    pages: [ATTENDANCE_RECORDS_PAGE, ATTENDANCE_MINE_PAGE],
  },
  {
    label: 'Attendance History',
    icon: CalendarClockIcon,
    superAdminOnly: true,
    pages: [ATTENDANCE_RECORDS_PAGE],
  },
  {
    label: 'Leave',
    icon: CalendarDaysIcon,
    scopes: ['all'],
    pages: [LEAVE_HISTORY_PAGE, LEAVE_MINE_PAGE],
  },
  {
    label: 'Shifts',
    icon: Clock3Icon,
    scopes: ['all'],
    pages: [SHIFTS_WEEK_PAGE, SHIFTS_TYPES_PAGE],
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
  {
    label: 'Holiday Settings',
    icon: CalendarCogIcon,
    pages: [
      { to: '/work-calendar', label: 'Holiday Calendar', permission: 'leave:manage' },
      { to: '/leave-types', label: 'Leave Types', permission: 'leave:manage', superAdminOnly: true },
    ],
  },
  { label: 'Roles & Permissions', icon: ShieldCheckIcon, pages: [{ to: '/roles', permission: 'roles:view' }] },
  { label: 'Activity Log', icon: HistoryIcon, pages: [{ to: '/activity', permission: 'activity:view' }] },
]

// Role, scope এবং employee record অনুযায়ী menu rules check করে।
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

// Page খোলার permission আছে কি না check করে।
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

// শুধু allowed menu items এবং pages রাখে।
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

// User-এর জন্য sidebar-এর final menu তৈরি করে।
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

// URL থেকে path এবং query আলাদা করে।
function splitTo(to) {
  const index = to.indexOf('?')
  if (index === -1) {
    return { path: to, query: null }
  }
  return { path: to.slice(0, index), query: new URLSearchParams(to.slice(index + 1)) }
}

// Current URL কোনো menu page-এর সাথে মেলে কি না check করে।
function pathMatches(path, pathname) {
  return pathname === path || pathname.startsWith(path + '/')
}

// Current page-এ থাকলে menu item active রাখে।
export function isItemActive(item, pathname) {
  return item.pages.some((page) => pathMatches(splitTo(page.to).path, pathname))
}

// Current URL ও query অনুযায়ী active dropdown page খুঁজে।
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

// Current page কোন sidebar item-এর মধ্যে আছে, সেটা খুঁজে।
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

// User-এর নিজের Attendance ও Leave page-এর URL ঠিক করে।
export function myAttendancePath(user) {
  return dataScope(user) === 'department' ? '/my-attendance' : '/attendance'
}

export function myLeavePath(user) {
  return dataScope(user) === 'department' ? '/my-leave' : '/leave'
}

// Login-এর পর user-এর প্রথম allowed page-এ পাঠায়।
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
