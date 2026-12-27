// All routes. Every page inside the app is wrapped in RequirePermission with
// the same permission key the sidebar uses (src/config/navigation.js) and the
// backend route checks.
import { createBrowserRouter } from 'react-router'
import { AppLayout } from '@/layouts/AppLayout'
import LoginPage from '@/pages/LoginPage'
import { NoAccessPage, NotFoundPage } from '@/pages/StatusPages'
import { RouteErrorPage } from '@/pages/RouteErrorPage'
import {
  ActivityLogPage,
  AssistantPage,
  AttendancePage,
  DashboardPage,
  DepartmentsPage,
  DesignationsPage,
  EmployeeDetailPage,
  EmployeeFormPage,
  EmployeesPage,
  ForcedPasswordPage,
  HolidayCalendarPage,
  LeavePage,
  LeaveTypesPage,
  ProfilePage,
  RoleFormPage,
  RolesPage,
  SchedulePage,
  ShiftsPage,
  TasksPage,
  WorkCalendarPage,
} from './lazyPages'
import { GuestOnly, HomeRedirect, RequireAuth, RequirePermission, RequireRole, RequireSuperAdmin, SessionGate } from './guards'

function guarded(permission, element) {
  return <RequirePermission permission={permission}>{element}</RequirePermission>
}

// Allow the page only for the roles in roleKeys (a list of role keys)
function roleOnly(roleKeys, element) {
  return <RequireRole roleKeys={roleKeys}>{element}</RequireRole>
}

export const router = createBrowserRouter([
  {
    element: <SessionGate />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        path: '/login',
        element: (
          <GuestOnly>
            <LoginPage />
          </GuestOnly>
        ),
      },
      {
        element: <RequireAuth />,
        children: [
          { path: '/change-password', element: <ForcedPasswordPage /> },
          {
            element: <AppLayout />,
            children: [
              { index: true, element: <HomeRedirect /> },
              { path: 'dashboard', element: guarded('dashboard:view', <DashboardPage />) },
              { path: 'profile', element: guarded('profile:view', <ProfilePage />) },
              { path: 'employees', element: guarded('employees:view', <EmployeesPage />) },
              { path: 'employees/new', element: guarded('employees:create', <EmployeeFormPage />) },
              { path: 'employees/:id', element: guarded('employees:view', <EmployeeDetailPage />) },
              { path: 'employees/:id/edit', element: guarded('employees:update', <EmployeeFormPage />) },
              { path: 'attendance', element: guarded('attendance:view', <AttendancePage />) },
              { path: 'leave', element: guarded('leave:view', <LeavePage />) },
              // Personal attendance and leave pages (used by Department Heads).
              { path: 'my-attendance', element: guarded('attendance:view', roleOnly(['department_head'], <AttendancePage key="mine" personal />)) },
              { path: 'my-leave', element: guarded('leave:view', <LeavePage key="mine" personal />) },
              { path: 'holidays', element: guarded('leave:request', <HolidayCalendarPage />) },
              { path: 'shifts', element: guarded('roster:view', <ShiftsPage />) },
              // Task Management: Employees see their own tasks here; HR and the Super Admin
              // manage tasks. Department Heads use /tasks for Team Tasks; /my-tasks is
              // their OWN tasks. The backend decides what each person may see and do.
              { path: 'tasks', element: guarded('dashboard:view', roleOnly(['super_admin', 'hr', 'department_head', 'employee'], <TasksPage />)) },
              { path: 'my-tasks', element: guarded('dashboard:view', roleOnly(['department_head'], <TasksPage key="mine" personal />)) },
              // My Schedule: everyone with roster:view; always the person's OWN schedule.
              { path: 'schedule', element: guarded('roster:view', <SchedulePage />) },
              // Departments and Designations: only the Super Admin and HR (the permission AND
              // the role). Employees and Department Heads get the "no access" page.
              { path: 'departments', element: guarded('departments:view', roleOnly(['super_admin', 'hr'], <DepartmentsPage />)) },
              { path: 'designations', element: guarded('designations:view', roleOnly(['super_admin', 'hr'], <DesignationsPage />)) },
              // Leave Types: Super Admin only (HR has leave:manage but may not open it).
              { path: 'leave-types', element: <RequireSuperAdmin><LeaveTypesPage /></RequireSuperAdmin> },
              // Holiday Calendar: HR and the Super Admin manage holidays (leave:manage).
              // Stored weekend days stay in the work calendar and remain Super Admin backend settings.
              { path: 'work-calendar', element: guarded('leave:manage', <WorkCalendarPage />) },
              { path: 'roles', element: guarded('roles:view', <RolesPage />) },
              { path: 'roles/new', element: guarded('roles:manage', <RoleFormPage />) },
              { path: 'roles/:id', element: guarded('roles:view', <RoleFormPage />) },
              { path: 'activity', element: guarded('activity:view', <ActivityLogPage />) },
              // AI Assistant: everyone with dashboard:view; each user only reaches their own conversations.
              { path: 'assistant', element: guarded('dashboard:view', <AssistantPage />) },
              { path: 'assistant/:conversationId', element: guarded('dashboard:view', <AssistantPage />) },
              { path: 'no-access', element: <NoAccessPage /> },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
])
