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
  AnnouncementsPage,
  AssistantPage,
  AttendancePage,
  DashboardPage,
  DepartmentsPage,
  DesignationsPage,
  EmployeeDetailPage,
  EmployeeFormPage,
  EmployeesPage,
  EventsPage,
  ForcedPasswordPage,
  HolidayCalendarPage,
  LeavePage,
  LeaveTypesPage,
  ProfilePage,
  RoleFormPage,
  RolesPage,
  SchedulePage,
  ShiftsPage,
  WorkCalendarPage,
} from './lazyPages'
import { GuestOnly, HomeRedirect, RequireAuth, RequirePermission, RequireSuperAdmin, SessionGate } from './guards'

function guarded(permission, element) {
  return <RequirePermission permission={permission}>{element}</RequirePermission>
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
              { path: 'holidays', element: guarded('leave:request', <HolidayCalendarPage />) },
              { path: 'shifts', element: guarded('roster:view', <ShiftsPage />) },
              // My Schedule: everyone with roster:view; always the person's OWN schedule.
              { path: 'schedule', element: guarded('roster:view', <SchedulePage />) },
              { path: 'departments', element: guarded('departments:view', <DepartmentsPage />) },
              { path: 'designations', element: guarded('designations:view', <DesignationsPage />) },
              // Leave Types: Super Admin only (HR has leave:manage but may not open it).
              { path: 'leave-types', element: <RequireSuperAdmin><LeaveTypesPage /></RequireSuperAdmin> },
              // Work Calendar: HR and the Super Admin manage holidays (leave:manage);
              // the page itself lets only the Super Admin change the weekend days.
              { path: 'work-calendar', element: guarded('leave:manage', <WorkCalendarPage />) },
              { path: 'roles', element: guarded('roles:view', <RolesPage />) },
              { path: 'roles/new', element: guarded('roles:manage', <RoleFormPage />) },
              { path: 'roles/:id', element: guarded('roles:view', <RoleFormPage />) },
              { path: 'activity', element: guarded('activity:view', <ActivityLogPage />) },
              { path: 'announcements', element: guarded('dashboard:view', <AnnouncementsPage />) },
              // Company Events: everyone views; only HR and the Super Admin manage (the page and the backend check).
              { path: 'events', element: guarded('dashboard:view', <EventsPage />) },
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
