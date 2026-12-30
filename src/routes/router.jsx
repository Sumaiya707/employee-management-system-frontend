// Main purpose: Maps URLs to pages and applies login, role, and permission guards.

// This file connects each URL with its page and controls who can access it.

import { createBrowserRouter } from 'react-router' // Used to create routes and decide which page opens at each URL.
import { AppLayout } from '@/layouts/AppLayout' // Main layout containing the common application design, such as sidebar and header.
import LoginPage from '@/pages/LoginPage' // Brings in the login page.
import { NoAccessPage, NotFoundPage } from '@/pages/StatusPages' // Brings in the pages for access denied and page not found.
import { RouteErrorPage } from '@/pages/RouteErrorPage' // Brings in the page shown when a routing error occurs.
import {
  ActivityLogPage,       // Page showing user activities.
  AssistantPage,         // AI Assistant page.
  AttendancePage,        // Attendance management page.
  DashboardPage,         // Main dashboard page.
  DepartmentsPage,       // Department management page.
  DesignationsPage,      // Designation management page.
  EmployeeDetailPage,    // Shows the details of one employee.
  EmployeeFormPage,      // Used to add a new employee or edit an employee.
  EmployeesPage,         // Shows the employee list.
  ForcedPasswordPage,    // Page where users must change their password.
  HolidayCalendarPage,   // Shows the holiday calendar.
  LeavePage,             // Leave management page.
  LeaveTypesPage,        // Page for managing leave types.
  ProfilePage,           // Shows the user's personal profile.
  RoleFormPage,          // Used to create or edit a role.
  RolesPage,             // Shows the list of roles.
  SchedulePage,          // Shows the user's work schedule.
  ShiftsPage,            // Shift management page.
  TasksPage,             // Task management page.
  WorkCalendarPage,      // Shows the company's work calendar.
} from './lazyPages' // Imports all these pages from the lazyPages file.

import { GuestOnly, HomeRedirect, RequireAuth, RequirePermission, RequireRole, RequireSuperAdmin, SessionGate } from './guards' // Imports the checks used to control page access.

// Checks the user's permission before showing a page.
function guarded(permission, element) { // Receives the required permission and the page to show.
  return <RequirePermission permission={permission}>{element}</RequirePermission> // Shows the page only if the user has that permission.
}

// Checks whether the user's role is allowed to open a page.
function roleOnly(roleKeys, element) {         // Receives the allowed roles and the page to show.
  return <RequireRole roleKeys={roleKeys}>{element}</RequireRole> // Shows the page only to users with an allowed role.
}

// Creates the routing system for the application.
export const router = createBrowserRouter([
  {
    element: <SessionGate />,          // Checks the user's login session before opening the application pages.
    errorElement: <RouteErrorPage />, // Shows the error page if something goes wrong while opening a route.

    children: [          // Contains the routes that come under SessionGate.
      {
        path: '/login', // Sets the URL for the login page.
        element: (
          <GuestOnly> {/* Allows visitors who are not logged in to access the login page. */}
            <LoginPage /> {/* Displays the login page. */}
          </GuestOnly> // Finishes the GuestOnly check.
        ),
      },
      {
        element: <RequireAuth />, // Checks that the user is logged in before accessing the pages below.
        children: [ // Contains all pages that require login.

          // Password change page.
          { path: '/change-password', element: <ForcedPasswordPage /> }, // Opens the required password change page.

          {
            element: <AppLayout />, // Displays the following pages inside the main application layout.
            children: [ // Contains the pages displayed inside AppLayout.

              { index: true, element: <HomeRedirect /> }, // Sends the user to their correct home page when they open the main application URL.

              // Dashboard page.
              { path: 'dashboard', element: guarded('dashboard:view', <DashboardPage />) }, // Opens Dashboard if the user has dashboard:view permission.

              // Personal profile page.
              { path: 'profile', element: guarded('profile:view', <ProfilePage />) }, // Opens Profile if the user has profile:view permission.

              // Employee list and employee management pages.
              { path: 'employees', element: guarded('employees:view', <EmployeesPage />) }, // Opens the employee list if the user can view employees.
              { path: 'employees/new', element: guarded('employees:create', <EmployeeFormPage />) }, // Opens the form to add an employee if the user can create employees.
              { path: 'employees/:id', element: guarded('employees:view', <EmployeeDetailPage />) }, // Opens the details of the employee whose ID is in the URL.
              { path: 'employees/:id/edit', element: guarded('employees:update', <EmployeeFormPage />) }, // Opens the edit form for the employee whose ID is in the URL.

              // Attendance and leave pages.
              { path: 'attendance', element: guarded('attendance:view', <AttendancePage />) }, // Opens the Attendance page if the user can view attendance.
              { path: 'leave', element: guarded('leave:view', <LeavePage />) }, // Opens the Leave page if the user can view leave records.

              // Department Heads can view their own attendance and leave.
              { path: 'my-attendance', element: guarded('attendance:view', roleOnly(['department_head'], <AttendancePage key="mine" personal />)) }, // Allows Department Heads with attendance permission to view their own attendance.
              { path: 'my-leave', element: guarded('leave:view', <LeavePage key="mine" personal />) }, // Opens the personal Leave page if the user has leave:view permission.

              // Holiday and shift pages.
              { path: 'holidays', element: guarded('leave:request', <HolidayCalendarPage />) }, // Opens the Holiday Calendar if the user has leave:request permission.
              { path: 'shifts', element: guarded('roster:view', <ShiftsPage />) }, // Opens the Shifts page if the user has roster:view permission.

              // Task pages for different user roles.
              { path: 'tasks', element: guarded('dashboard:view', roleOnly(['super_admin', 'hr', 'department_head', 'employee'], <TasksPage />)) }, // Allows the listed roles with dashboard:view permission to access Tasks.
              { path: 'my-tasks', element: guarded('dashboard:view', roleOnly(['department_head'], <TasksPage key="mine" personal />)) }, // Allows Department Heads with dashboard:view permission to view their own tasks.

              // Show the user's own work schedule.
              { path: 'schedule', element: guarded('roster:view', <SchedulePage />) }, // Opens the user's Schedule if they have roster:view permission.

              // Only HR and Super Admin can access these pages.
              { path: 'departments', element: guarded('departments:view', roleOnly(['super_admin', 'hr'], <DepartmentsPage />)) }, // Allows HR and Super Admin with departments:view permission to manage departments.
              { path: 'designations', element: guarded('designations:view', roleOnly(['super_admin', 'hr'], <DesignationsPage />)) }, // Allows HR and Super Admin with designations:view permission to manage designations.

              // Only Super Admin can access Leave Types.
              { path: 'leave-types', element: <RequireSuperAdmin><LeaveTypesPage /></RequireSuperAdmin> }, // Allows only Super Admin to open the Leave Types page.

              // HR and Super Admin can manage the work calendar.
              { path: 'work-calendar', element: guarded('leave:manage', <WorkCalendarPage />) }, // Opens the Work Calendar if the user has leave:manage permission.

              // Role management pages.
              { path: 'roles', element: guarded('roles:view', <RolesPage />) }, // Opens the Roles list if the user can view roles.
              { path: 'roles/new', element: guarded('roles:manage', <RoleFormPage />) }, // Opens the form to create a new role if the user can manage roles.
              { path: 'roles/:id', element: guarded('roles:view', <RoleFormPage />) }, // Opens the role form for the role whose ID is in the URL.

              // Activity history page.
              { path: 'activity', element: guarded('activity:view', <ActivityLogPage />) }, // Opens the Activity Log if the user can view activity records.

              // AI Assistant and individual conversations.
              { path: 'assistant', element: guarded('dashboard:view', <AssistantPage />) }, // Opens the AI Assistant if the user has dashboard:view permission.
              { path: 'assistant/:conversationId', element: guarded('dashboard:view', <AssistantPage />) }, // Opens a specific AI Assistant conversation using its ID.

              // Show an access denied page.
              { path: 'no-access', element: <NoAccessPage /> }, // Displays a message when the user is not allowed to access a page.

              // Show a not found page for unknown URLs.
              { path: '*', element: <NotFoundPage /> }, // Displays the Not Found page if the URL does not match any route.
            ],
          },
        ],
      },
    ],
  },
])