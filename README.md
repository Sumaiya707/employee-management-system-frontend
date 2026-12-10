# 🖥️ PeopleDesk — EMS Frontend

**React user interface for the Employee Management System (EMS): login, role-based dashboards, employees, attendance and leave.**

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-JSX-F7DF1E?logo=javascript&logoColor=black)
![Status](https://img.shields.io/badge/Status-In_development-orange)

> 🔗 **This is one half of one application.** All data comes from the EMS REST API in the backend repository: [employee-management-system](https://github.com/Sumaiya707/employee-management-system). The frontend never connects to MongoDB.

---

## 📚 Documentation

| Document | What it contains |
|---|---|
| [docs/PLAN.md](docs/PLAN.md) | Frontend tasks and status, connection contract, sidebar rule, backend features not available yet |
| [docs/ASSETS.md](docs/ASSETS.md) | Source and licence of the login photograph |
| [Backend API reference](https://github.com/Sumaiya707/employee-management-system/blob/main/docs/API.md) | Every endpoint this frontend calls |
| [Backend README](https://github.com/Sumaiya707/employee-management-system/blob/main/README.md) | How to run the API and its databases |

---

## 📌 Current Status

> ⚠️ **Frontend development has started; the EMS is not complete.** The screens below are built against the real API. Logged-in screens have not yet been tested with real accounts (see the checklist at the end).

| Area | What works |
|---|---|
| Login | Split-screen page, email + password only, validation, show/hide password, backend error messages, "server unreachable" warning |
| Session | Restored with `GET /api/auth/me` on reload; ends cleanly on any `401`; logout waits for the backend |
| Forced password change | Users with `mustChangePassword` only see the change-password screen until they set their own password |
| Navigation | Sidebar (desktop) and drawer (mobile) show only pages allowed by the user's permissions; every route is guarded too |
| Dashboards | Super Admin and HR: Today's attendance, Approved leave this month, Employees by department (Super Admin also Recent activity; HR also My workday and My recent activity). Employee: Today's attendance, My employment, My attendance this month, My pending leave requests, My leave balances. All from `GET /api/dashboard` |
| My Profile | Account and employment details; edit own phone, address, emergency contact; change password |
| Employees | List with search, filters (incl. department), sorting, pagination; details; create (with login account); edit, incl. department (required, chosen first; "Company level" for a company-level position such as Chief Executive Officer) and designation (required: the position, only the designations of the chosen department or company level; there is no separate job title) and job status (Active, Resigned or Terminated: Resigned and Terminated block login); On leave shown automatically from approved leave; reset password |
| Departments, Designations | The six departments (Multimedia, Marketing, Management, Production, Administration, IT); list with search and status filter (Designations also by department or Company level, shown as "Department — Designation" / "Company — Designation"); Super Admin and HR: add, edit, activate / deactivate and delete records that nothing uses. Employees with the view permission see a read-only list |
| Attendance | Clock in / out (employees with a record, never blocked by shifts); own or organisation records with the shift of the day and Present / Late, Clocked in / Incomplete badges; HR correction with note; HR / Super Admin "Daily status" tab with one status per employee for a chosen day (Present, Late, Clocked in, Incomplete, On leave, Holiday, Not scheduled, Absent, Not clocked in yet) |
| Shifts and roster | HR / Super Admin: Shifts tab (add, edit, activate / deactivate regular shifts: name, start / end time, working days, grace period; the company's regular shifts are Morning 09:00–17:00 and Evening 14:00–22:00) and Roster tab (assign a shift to an employee for a date range; edit; delete future entries). Employees: "My Roster", their own entries read-only, and "Today's shift" on the dashboard |
| Leave | Request with an active leave type (its payment type and allowance are shown), counted in working days; cancel own pending request; HR review (approve / reject with note) |
| Leave balances | Table with allowance, used, pending and remaining per leave type and year (last / this / next year) on My Leave and, for HR / Super Admin, on the employee details page. The request form shows the available days and disables Submit when the request needs more days than are left, or a "per year" request crosses two years. The review dialog shows the balance and disables Approve when approved + pending days are over the current allowance (Reject stays available) |
| Leave Types | Super Admin only (HR and employees do not see it and get Forbidden by URL): add, edit, activate / deactivate leave types (paid / unpaid, allowance rule), and delete a leave type that no request uses (active or inactive) |
| Work Calendar | HR and the Super Admin (`leave:manage`; employees get Forbidden by URL): add, edit and delete holidays (category, who it is for, how the date is decided, tentative / confirmed); only the Super Admin chooses the weekend days and saves the calendar for the first time. Leave cannot be requested until the work calendar is saved |
| Workforce accounts | No separate User Accounts page: every Employee and HR person is created on Employees → New Employee (one Save = one record + one linked login account). The Super Admin chooses the login role (Employee or HR) and changes it on Edit; HR always creates Employees. Details shows the login role; Edit and Reset password are hidden for your own record and, for HR users, for HR people. HR staff with a record get "My workday" on the dashboard and Mine / Organisation (or My roster) views on Attendance, Leave and Shifts |
| Roles & Permissions | Super Admin: list, create custom roles, edit permissions and data scope, activate / deactivate custom roles |
| My Schedule | Everyone with `roster:view` (Workplace → My Schedule, `/schedule`): their OWN shifts, days off, holidays and leave on a Month view (Monday-first grid) or a Week view (seven day columns, Monday to Sunday), with Previous / Today / Next and a legend. Approved leave (green) and pending leave (dashed, "pending") are shown on every date of the request. Dates are Bangladesh-local. A user without an employee record sees a short notice instead. Company events are shown too (party-popper label, "✓" when you registered) |
| Company Events | Everyone (`dashboard:view`, Overview → Company Events, `/events`), Upcoming / Past, as a responsive gallery (1 / 2 / 3 columns): each card has a large cover photo (or a colourful picture for its category: celebration, annual event, meeting, training, office activity), a date sheet, the title, date, time, location, description (Show more) and the registration status. Anyone with their own employee record (HR staff included) can Register / Cancel registration; only the number registered is shown, never who. HR and the Super Admin (with or without an employee record) also get New event, Edit (with cover image upload, replace and remove: JPG, PNG or WebP up to 2 MB), Registrations (who registered) and Delete with confirmation on each card |
| AI Assistant | Everyone (`dashboard:view`): one read-only assistant (Google Gemini, called only by the backend) that answers from the user's own permitted PeopleDesk data. Conversation list with New chat, open / continue / rename / delete own conversations, 25 exchanges at a time with "Load earlier messages", Thinking indicator, error message with Try again (the question stays in the box), questions left today, historical-answer label. Answers are shown as plain text |
| Workplace Reports | Employees only (Workplace → My Reports, `/my-reports`): report a workplace concern or incident to HR, Identified or Anonymous, with category, description, exact or approximate date, optional time and location, person involved (none, or someone outside PeopleDesk), Immediate Danger Yes / No (Yes shows an emergency warning) and up to 5 files (PDF, JPG, PNG, WebP, DOCX, 10 MB each). Own reports only, with status (New, Under Review, Resolved) and its history; edit, delete and change files only while New; messages with HR until Resolved. HR only (Workplace → Workplace Reports, `/workplace-reports`): all reports with category, status and priority filters; reporter name, or "Anonymous"; view files (no editing or uploads); priority; status New → Under Review → Resolved (no going back); messages; delete. The Super Admin has no access |
| Notifications | Bell in the header with the unread count: HR is told about new reports, the employee about status changes. Mark one or all as read; opening one goes to the report |
| Theme | Light, dark and system mode, remembered in the browser |

Not built because the backend has no API for it yet: activity log page, reports, forgot password. See [docs/PLAN.md](docs/PLAN.md).

---

## 🚀 How It Works

```
Browser ── PeopleDesk (http://localhost:5173)          ← this repository
              │  /api/... with credentials: "include"
              │  (Vite dev proxy → backend)
              ▼
           EMS REST API (http://localhost:5000/api)    ← backend repository
              │
              ▼
           MongoDB Atlas
```

- **Login session:** the backend sets an `HttpOnly` cookie `ems_token`. JavaScript cannot read it, and the app never stores a token anywhere.
- **Who is logged in:** `GET /api/auth/me` returns the user, role and `permissions`. Pages and actions are shown from that list; the backend still checks every request.
- **Roles:** Super Admin, HR and Employee (custom roles also work, because everything is driven by permission keys, not role names).
- **CORS / CSRF:** the backend accepts browser requests only from its `CLIENT_URL`, `http://localhost:5173` in development.

---

## 🛠️ Tech Stack

| Area | Library |
|---|---|
| UI | React 19, JavaScript (JSX) |
| Build tool | Vite 8 (`@vitejs/plugin-react`) |
| Routing | React Router 8 (needs Node.js 22.22 or newer) |
| State and API calls | Redux Toolkit 2 + RTK Query |
| Forms and validation | React Hook Form 7 + Zod 4 (`@hookform/resolvers`) |
| Styling | Tailwind CSS 4 with colour tokens for light and dark mode (`src/index.css`) |
| Components | shadcn/ui-style components on Radix UI (`src/components/ui/`, `components.json`) |
| Charts | Recharts 3 (dashboard only, loaded on demand) |
| Icons, toasts | Lucide React, Sonner |
| Linting | ESLint 10 |

---

## ⚙️ Installation

### Prerequisites
- Node.js 22.22 or newer, and npm
- The EMS backend running (see the backend README), normally on http://localhost:5000

### Steps

1. **Install dependencies**
   ```bash
   cd E:\Employee-Management-System-Frontend
   npm install
   ```
2. **Start the development server**
   ```bash
   npm run dev
   ```
3. Open http://localhost:5173 and log in with an account from the backend.

No `.env` file is needed. In development the app calls `/api/...` and Vite forwards it to the backend:

| Setting | Where | Default | Purpose |
|---|---|---|---|
| `EMS_API_TARGET` | shell, when starting `npm run dev` | `http://localhost:5000` | Where the development proxy sends `/api` (e.g. a backend on another port) |
| `VITE_API_BASE_URL` | shell or `.env`, when building | `/api` | API address baked into a production build, e.g. `https://api.example.com/api` |

The dev server always uses port **5173** (`strictPort`), because the backend only accepts browser requests from its `CLIENT_URL`, `http://localhost:5173`. `.env` files are git-ignored.

---

## 📜 Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server on http://localhost:5173 with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the `dist/` build locally |
| `npm run lint` | Run ESLint |

---

## ▶️ Running the Whole Application

Use two terminals, one for the backend and one for the frontend:

```bash
# Terminal 1: backend API
cd E:\Employee-Management-System-Backend
npm run dev

# Terminal 2: frontend
cd E:\Employee-Management-System-Frontend
npm run dev
```

---

## 📁 Project Structure

```
src/
├── main.jsx, App.jsx        Start: Redux store, theme, router, toasts
├── index.css                Tailwind + light/dark colour tokens
├── app/                     Redux store, theme provider
├── api/                     baseApi.js (RTK Query, session handling), health.js
├── config/                  brand.js (name and wording), navigation.js (pages + permissions)
├── routes/                  router.jsx, guards.jsx (session, auth, permission, role), lazyPages.js
├── layouts/                 AppLayout, Sidebar, Header (user menu, theme, mobile drawer)
├── pages/                   Login, forced password change, status pages
├── features/
│   ├── assistant/           AssistantPage, ConversationList, ChatPanel, assistantApi (AI Assistant)
│   ├── auth/                authApi, authSlice, useSession, ChangePasswordForm
│   ├── dashboard/           DashboardPage (loads data, picks the dashboard), AdminDashboard,
│   │                        HrDashboard, EmployeeDashboard, SharedSections, widgets
│   ├── profile/             ProfilePage, profileApi, useOwnEmployee
│   ├── schedule/            SchedulePage, MonthView, WeekView, ScheduleItem, scheduleApi (My Schedule)
│   ├── employees/           list, details, create/edit form, employeesApi
│   ├── events/              EventsPage, EventCard, EventCover, EventFormDialog, EventRegistrationsDialog,
│   │                        eventCategories, eventsApi (Company Events)
│   ├── attendance/          AttendancePage, TodayAttendanceCard, correction dialog, DailyStatusTable
│   ├── shifts/              ShiftsPage (Shifts + Roster tabs, My Roster), shift and roster dialogs, shiftsApi
│   ├── leave/               LeavePage, request and review dialogs
│   ├── notifications/       NotificationBell, notificationsApi (header bell)
│   ├── workplaceReports/    MyReportsPage, MyReportDetailsPage (Employee), WorkplaceReportsPage,
│   │                        HrReportDetailsPage (HR), ReportFormDialog, AttachmentPicker,
│   │                        ReportInformation, ReportMessages, ReportStatus, reportOptions,
│   │                        workplaceReportsApi
│   └── roles/               RolesPage, RoleFormPage
├── components/              Shared pieces (forms, tables, states, dialogs) and ui/ (shadcn-style)
├── hooks/                   useListParams (filters in the URL)
├── lib/                     apiError, format, validation (mirrors backend rules), permissions, theme
└── assets/                  login-workplace.jpg (CC0, see docs/ASSETS.md)
```

---

## ✅ Manual test checklist (with real accounts)

Run backend and frontend, then for **each role** (Super Admin, HR, Employee):

1. Log in → lands on the dashboard for that role; reload the page → still logged in.
2. The sidebar shows only that role's pages; opening another page's address shows "Access denied".
3. Employee: clock in / out (with and without a shift), see My Roster and today's shift, request and cancel leave, edit contact details.
4. HR: create an employee → log in as that employee → must set a new password first.
5. HR: review leave, correct attendance, set an employee to Resigned (login blocked) and back to Active (login restored).
6. HR: create a shift, assign it in the roster, try an overlapping entry (refused), open the Daily status tab.
7. Super Admin: create an HR person on New Employee (login role HR) → log in as them → change the temporary password → clock in, request leave, open My roster; set them to Terminated and back to Active; edit a role, deactivate a custom role.
8. Workplace Reports: Employee submits an Identified and an Anonymous report (with a file), edits and messages while New; HR sees the name or "Anonymous", sets priority, starts review, resolves; the employee gets notifications and can no longer edit, then no longer message. The Super Admin gets "Access denied" on both pages.
9. Log out → back on the login page; the browser back button does not reopen the app.
10. Switch light / dark mode; try a phone-sized window.
