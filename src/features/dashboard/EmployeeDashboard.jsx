// Employee dashboard (the backend sends layout "personal"): my day, my month, my leave.
// (The job details line is in the page header, see DashboardPage.)
//   Main column:  "My day" (clock in / out and lunch), my attendance this month
//   Side column:  my leave balance with "Request leave", my pending requests
//   Below:        the latest announcements
import { DashboardColumns } from './cards'
import { MyTodaySection } from './MyTodaySection'
import { AnnouncementsSection, MyLeaveBalanceSection, MyMonthSection, MyPendingLeaveSection } from './SharedSections'

// data = the "data" part of the GET /api/dashboard answer.
export function EmployeeDashboard({ data }) {
  return (
    <div className="flex flex-col gap-5">
      <DashboardColumns
        main={
          <>
            <MyTodaySection data={data} />
            <MyMonthSection data={data} />
          </>
        }
        side={
          <>
            <MyLeaveBalanceSection data={data} />
            <MyPendingLeaveSection data={data} />
          </>
        }
      />
      <AnnouncementsSection />
    </div>
  )
}
