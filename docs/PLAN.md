# 🗺️ EMS Frontend — Plan

Statuses: Not Started, In Progress, Blocked, Implemented, Tested, Verified, Approved.

The frontend and the backend are separate repositories that make up **one** application. The backend's plan (permission catalogue, roles, rules, models) is in the backend repository: [PLAN.md](https://github.com/Sumaiya707/employee-management-system/blob/main/PLAN.md). Task IDs are shared between the two plans.

---

## 📋 Frontend tasks

| ID | Task | Depends on (backend) | Status |
|---|---|---|---|
| T8 | Foundation: Tailwind v4 (light + dark), shadcn-style components, React Router 8, Redux Toolkit + RTK Query, Vite proxy | T1 | Implemented |
| T9 | Login page, session restore, forced password change, protected routes, Forbidden / Not Found | T3, T8 | Implemented (login screens tested; real login not yet tested, see below) |
| T10 | App layout: permission-based sidebar, header, mobile drawer, theme toggle, logout | T9 | Implemented |
| T11 | Three role dashboards (`admin`, `organisation`, `personal` layouts of `GET /api/dashboard`) | T7, T10 | Implemented |
| T12 | Pages: My Profile, Employees, Attendance, Leave, User Accounts, Roles & Permissions | T4–T7d, T10 | Implemented |
| T12b | Per-user permission overrides page (`GET/PATCH /api/users/:id/permissions`) | T5 | Not Started |
| T12c | Departments and Designations pages; department and designation on the employee form, details, list (column + filter) and My Profile | T7e | Implemented |
| T12d | Leave Types and Work Calendar pages (Super Admin only: `superAdminOnly` sidebar items, `RequireSuperAdmin` route guard); the leave request form loads active leave types, shows paid / unpaid and allowance, and counts working days | T7f | Implemented |
| T12e | Leave balances: `LeaveBalanceTable` (My Leave, employee details for HR / Super Admin), balance line and checks in the leave request form (Submit disabled), balance and allowance check in the review dialog (Approve disabled, Reject available) | T7g | Implemented |
| T12f | Employment status decides login: job status dropdown with Active / Resigned / Terminated (employee form; HR accounts in the Edit account dialog, not for Super Admin accounts); Activate / Deactivate buttons and the "Record status" filter removed; badges show `currentStatus` (On leave automatic) on the employee list, details, My Profile and dashboards | T7h | Implemented |
| T12g | Job title removed: the employee form has Department (optional) and Designation (required, "Select a designation"); the designation name is shown where the job title was (employee list column, details header, employee dashboard, recent hires); My Profile and details keep their Designation row | T7i | Implemented |
| T12h | Regular shifts and the shift roster: Shifts page (sidebar "Shifts", or "My Roster" for Employees, `roster:view`) with a Shifts tab (add, edit, activate / deactivate; five fields; overnight shown) and a Roster tab (assign a shift for a date range, edit, delete future entries; only the end date for a started entry); Employees see their own roster read-only. Attendance: Shift column, Present / Late and Clocked in / Incomplete badges, a Daily status tab for HR / Super Admin (Absent, On leave, Holiday, Not scheduled, Not clocked in yet); night shift clock-out on the Today card; "Today's shift" on the employee dashboard | T7j | Implemented |
| T12i | One Employees page for the whole workforce: Login role (Employee / HR, Super Admin only) on the New Employee and Edit forms; Role column on the list; login role on Details; Edit / Reset password hidden for your own record and (for HR) for HR people; HR dashboard "My workday" (clock in/out, today's shift) when the HR account has a record; Mine / Organisation on Attendance and Leave, My roster on Shifts; the User Accounts page removed (sidebar, route and `features/users/`) | T7k | Implemented |
| T12j | Leave Types page: Delete button on every leave type (active or inactive), with a "Delete permanently?" confirmation; the backend refuses a leave type that any leave request uses, and its message is shown | T7l | Implemented |
| T12k | Dashboard statistics: Super Admin and HR show Today's attendance (Clocked in, Still working, Finished, On leave, Not clocked in yet), Approved leave this month and Employees by department (Super Admin also Recent activity; HR also My workday and My recent activity); the Employee dashboard shows Today's attendance, My employment, My attendance this month, My pending leave requests and My leave balances. Removed dashboard-only sections: stat cards, work queue, status chart, recent hires, employment types, pending leave list, accounts, roles (`useCounts.js` deleted) | T7m | Implemented |
| T12l | Missing list filters: Designation filter on Employees (FR-015, FR-022); Employee and Department filters on the Attendance Organisation tab (FR-027), together with the existing filters | T7m | Implemented |
| T12m | Activity Log page (FR-040): sidebar item "Activity Log" under Administration and route `/activity`, both guarded by `activity:view` (Super Admin always, HR only when granted on Roles & Permissions); read-only table (date and time, done by, module, action, details), newest first, 20 per page; filters Person (name or email, hidden for scope self), Module, Action (the actions of the chosen module) and From / To | FR-040 backend | Implemented |
| T12n | Report exports (FR-009, FR-027): shared "Export" menu with "Export as CSV" and "Export as PDF" (`components/ExportButtons.jsx`, `lib/download.js`) on Employees (Employee Directory, HR / Super Admin only), Attendance (Organisation and Mine tabs, current filters), Leave Requests / My Leave (current status and view), the leave balance card on My Leave and Employee Details, and a "Leave balance report" card for all currently employed employees (Organisation view, chosen year); the backend decides what each user may export; "Reports" module on the Activity Log page | Report export backend | Implemented |
| T12o | Profile photo (FR-016, FR-018): `UserAvatar` shows the photo, or the initials when there is none (or it cannot be loaded); "Upload photo" / "Change photo" on My Profile for every role (JPG, PNG or WebP, at most 2 MB, checked before sending); the photo shows on My Profile, the header, the sidebar, the Employees list and Employee Details; "Photo update" action in the Activity Log filter | Profile photo backend | Implemented |
| T12p | Company announcements: sidebar "Announcements" for everyone (`dashboard:view`); HR and Super Admin get a table with State (Draft, Scheduled, Live, Expired) filter, "New announcement", Edit (Save as draft / Publish for drafts, Save changes for published ones; no unpublish) and Delete with confirmation; Employees see live announcements as cards, "Read" opens the full text; important ones have a red badge and border; "Latest announcements" (3 newest) on the Employee Dashboard; "Announcements" module in the Activity Log filter | Announcements backend | Implemented |
| T12q | Company Holiday Calendar (read-only): sidebar "Holiday Calendar" and route `/holidays` for everyone with `leave:request` (Super Admin, HR, Employee); a Monday-first monthly calendar built from the existing work calendar (`GET /api/work-calendar`, no backend change): whole weeks with the last / first days of the neighbouring months in muted colours, holidays as small coloured labels in their date cells (clicking one shows a popover with the name and full date), weekend days from the saved weekend settings in light grey (a holiday on a weekend stays a holiday), today's date in a filled circle, Today / Previous / Next (also across years), legend, and a list of the month's holidays below (readable on phones); "not set up yet" message when the work calendar was never saved. Holidays are still managed only on the Work Calendar page (HR and the Super Admin since T12u) | Work calendar backend (existing) | Implemented |
| T12r | Leave supporting documents (FR-034): "Supporting documents (optional)" in the Request leave form (up to 2, PDF / JPG / PNG, at most 5 MB each, checked before sending; chosen files listed with Remove); one Submit saves the request and then uploads the documents (a failed upload is reported and can be retried from the details); the request details list the documents with View (new tab) and Download for everyone who may see the request, and Replace / Add document for the owner while pending; "Document upload" action in the Activity Log filter | Leave documents backend | Implemented |
| T12s | Employee Records: sidebar "Employee Records" (the Employees page, HR / Super Admin) and "My Personnel Information" (My Profile, everyone); personal information on both (present and permanent address, emergency contact, optional family: father's, mother's and spouse's name, number of children) in the employee's own form and the HR / Super Admin edit form; a shared "Documents" card (category, upload PDF / JPG / PNG up to 10 MB, view, download; Delete only for HR and Super Admin) on Employee Details and My Personnel Information; the passport-size photograph is the existing profile photo; no checklist or onboarding step; "Employee document upload / delete" actions in the Activity Log filter | Employee Records backend | Implemented |
| T12t | Company department structure: Departments and Designations pages managed by the Super Admin and HR (`departments:manage`, `designations:manage`: add, edit, activate / deactivate, and Delete with confirmation; the backend refuses to delete a record that is still used and its message is shown); the designation form has a required Department with a "Company level (no department)" choice for company-level positions such as Chief Executive Officer (locked while employees have the designation); Department filter on the Designations page incl. "Company level"; the designation shown as "Department — Designation" or "Company — Designation" (`designationLabel` in `lib/format.js`) on the Designations list, the employee list column and Designation filter, and Employee Details; the employee form asks for the Department (or Company level) first, lists only the matching active designations ("Select a department first" until one is chosen) and clears the designation when the choice changes | T7n | Implemented |
| T12u | Holiday management (phases 2–3): Work Calendar page for HR and the Super Admin with a holiday table and one Add / Edit form (`HolidayFormDialog.jsx`: name, date, category, holiday for, how the date is decided, Tentative / Confirmed), Delete with confirmation, every change saved at once with the "someone else changed it" (409) reload; weekend days editable by the Super Admin only; Holiday Calendar shows who a holiday is for, its category and a Tentative badge. Employee religion: required dropdown on the new-employee form, "Not set yet" allowed when editing an older record, shown on Employee Details and (read-only) My Personnel Information, never in lists | T7n | Implemented |
| T12v | Holiday management (phase 4): the leave request form counts only the holidays marked `appliesToMe` by the backend (everyone holidays plus those of the employee's religion), so the working-day total it shows matches the days the backend saves; no religion matching in React | T12u | Implemented |
| T12w | Holiday management (phases 5–6): attendance and dashboards use each employee's own holidays (backend); the Daily status banner and the dashboard "Holiday" note mean a holiday for everyone, a religion's holiday shows as "Holiday" only in its employees' rows; docs updated (Work Calendar managed by HR and the Super Admin). Holiday Calendar: employees see only their own holidays (the backend sends them nothing else; the page also checks `appliesToMe`); HR and the Super Admin (`leave:manage`) see all. Clock-in on a holiday or weekly day off shows the backend's refusal message | T12v | Implemented |
| T12x | PeopleDesk AI Assistant: sidebar "AI Assistant" (Overview, `dashboard:view`) and routes `/assistant`, `/assistant/:conversationId`; `features/assistant/` (AssistantPage, ConversationList, ChatPanel, assistantApi with its own cache labels added through `enhanceEndpoints`, so `baseApi.js` is unchanged); conversation list (New chat, newest first, Newer / Older pages; a "Chats" dialog on small screens); chat with question and answer bubbles (plain text), Thinking indicator, Enter to send, 2000-character counter, questions left today, "not set up yet" and daily-limit messages, errors with Try again (question kept), Load earlier messages, Rename and Delete (with confirmation), historical-answer label. The browser never sees the Gemini key | AI Assistant backend | Implemented |

**"Implemented" means built, linted and production-built.** Logged-in pages still need a manual run with real accounts for each role before they can be marked Tested (see the README checklist).

T13 (Postman complete, three-role manual test run, docs final) stays in the backend plan and depends on T1–T12.

---

## 🔌 Connection to the backend (contract)

| Topic | Rule |
|---|---|
| API base | All endpoints are under `/api` ([API reference](https://github.com/Sumaiya707/employee-management-system/blob/main/docs/API.md)) |
| Development address | Backend `http://localhost:5000`, frontend `http://localhost:5173` (the backend's `CLIENT_URL`) |
| Calls | One RTK Query API (`src/api/baseApi.js`): `fetchBaseQuery({ baseUrl: "/api", credentials: "include" })`; feature files inject their endpoints |
| Session | `HttpOnly` cookie `ems_token`, 30-minute sliding expiry; restored on page load with `GET /api/auth/me`, re-checked when the window regains focus. Nothing is stored in localStorage or sessionStorage |
| Session end | Any `401` (except login / me / logout) clears the session and the RTK Query cache and shows the login page with the backend's message |
| Rule P1 | A `403` carrying `errors.mustChangePassword` sends the user to `/change-password` |
| Responses | `{ success, message, data, meta }`; `data.errors.<field>` (dotted keys) are shown on the matching form fields. `5xx` details are never shown |
| Database | The frontend never talks to MongoDB, only to the API |

---

## 🧭 Sidebar and page rule (T10)

`src/config/navigation.js` lists the implemented pages, each with its required permission key. The sidebar shows the pages whose permission is in `GET /api/auth/me` → `permissions`. Every page route is also wrapped in `RequirePermission` with the same key (`src/routes/router.jsx`), and the backend checks again, so hiding a link is never the only protection. While `mustChangePassword` is true, only the change-password screen opens (the backend enforces the same).

Self-service actions (clock in/out, request leave) are shown only when `GET /api/profile` returns an employee record, because the backend refuses them for accounts without one (HR, Super Admin).

---

## 🚧 Backend features not available yet (no page built on purpose)

| Missing in the backend | Effect in the frontend |
|---|---|
| Activity log list endpoint (only dashboard sections exist) | Activity is shown on dashboards only; no Activity Log page |
| Reports API (`reports:view` exists, no routes) | No Reports page |
| Password reset by email / forgot password | No "Forgot password" link; administrators reset passwords |
