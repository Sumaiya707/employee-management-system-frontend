// All routes. Every page inside the app is wrapped in RequirePermission with
// the same permission key the sidebar uses (src/config/navigation.js) and the
// backend route checks.
import { Navigate, createBrowserRouter } from 'react-router'
import { AppLayout } from '@/layouts/AppLayout'
import LoginPage from '@/pages/LoginPage'
import { NoAccessPage, NotFoundPage } from '@/pages/StatusPages'
import { RouteErrorPage } from '@/pages/RouteErrorPage'
import {
  ActivityLogPage,
  AnnouncementsPage,
  AssistantPage,
  MonitorPage,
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
  HrReportDetailsPage,
  LeavePage,
  LeaveTypesPage,
  EmployeeSalaryPage,
  MyPayslipsPage,
  MyReportDetailsPage,
  MyReportsPage,
  MySalaryPage,
  PayrollPersonPage,
  PayrollRunPage,
  PayrollRunsPage,
  ProfilePage,
  RoleFormPage,
  RolesPage,
  SalariesPage,
  SchedulePage,
  ShiftsPage,
  TasksPage,
  TeamRosterPage,
  WorkCalendarPage,
  WorkplaceReportsPage,
} from './lazyPages'
import { GuestOnly, HomeRedirect, RequireAuth, RequirePermission, RequireRole, RequireSuperAdmin, SessionGate } from './guards'
import LegacyMonitorCaseRedirect from './LegacyMonitorCaseRedirect'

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
              // Only the own records (a Department Head's /attendance and /leave are the team's).
              { path: 'my-attendance', element: guarded('attendance:view', <AttendancePage key="mine" personal />) },
              { path: 'my-leave', element: guarded('leave:view', <LeavePage key="mine" personal />) },
              { path: 'holidays', element: guarded('leave:request', <HolidayCalendarPage />) },
              { path: 'shifts', element: guarded('roster:view', <ShiftsPage />) },
              { path: 'team-roster', element: guarded('roster:view', <TeamRosterPage />) },
              // Task Management: Employees see their own tasks here; HR, the Super Admin
              // and Department Heads (their team) manage tasks. /my-tasks is a Department
              // Head's OWN tasks. The backend decides what each person may see and do.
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
              // AI Work Coordinator: everyone; the backend decides each section's data and actions.
              // Needs Attention and My Work are chosen by role and permissions inside the page.
              { path: 'ai-work-coordinator', element: guarded('dashboard:view', <MonitorPage />) },
              { path: 'ai-work-coordinator/:caseId', element: guarded('dashboard:view', <MonitorPage />) },
              // Old AI Monitor / AI Tasks links and stored notifications redirect to the
              // new page (each role lands on its default section; a case link keeps its id).
              { path: 'ai-monitor', element: <Navigate to="/ai-work-coordinator" replace /> },
              { path: 'ai-monitor/:caseId', element: <LegacyMonitorCaseRedirect /> },
              { path: 'ai-tasks', element: <Navigate to="/ai-work-coordinator" replace /> },
              // Workplace Reports: Employees and Department Heads submit and follow their
              // OWN reports; only HR manages all of them (the backend checks the same).
              { path: 'my-reports', element: roleOnly(['employee', 'department_head'], <MyReportsPage />) },
              { path: 'my-reports/:id', element: roleOnly(['employee', 'department_head'], <MyReportDetailsPage />) },
              { path: 'workplace-reports', element: roleOnly(['hr'], <WorkplaceReportsPage />) },
              { path: 'workplace-reports/:id', element: roleOnly(['hr'], <HrReportDetailsPage />) },
              // Salaries (Payroll): HR and the Super Admin with payroll:view (the backend also
              // requires the "all" data scope). My Salary: the person's OWN salary, for every
              // role that has an employee record (the Super Admin has none).
              { path: 'salaries', element: guarded('payroll:view', roleOnly(['super_admin', 'hr'], <SalariesPage />)) },
              { path: 'salaries/:employeeId', element: guarded('payroll:view', roleOnly(['super_admin', 'hr'], <EmployeeSalaryPage />)) },
              { path: 'my-salary', element: roleOnly(['employee', 'department_head', 'hr'], <MySalaryPage />) },
              // Monthly payroll: HR and the Super Admin. My Payslips: the person's OWN payslips.
              { path: 'payroll', element: guarded('payroll:view', roleOnly(['super_admin', 'hr'], <PayrollRunsPage />)) },
              { path: 'payroll/:runId', element: guarded('payroll:view', roleOnly(['super_admin', 'hr'], <PayrollRunPage />)) },
              { path: 'payroll/:runId/people/:lineId', element: guarded('payroll:view', roleOnly(['super_admin', 'hr'], <PayrollPersonPage />)) },
              { path: 'my-payslips', element: roleOnly(['employee', 'department_head', 'hr'], <MyPayslipsPage />) },
              { path: 'no-access', element: <NoAccessPage /> },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
])
