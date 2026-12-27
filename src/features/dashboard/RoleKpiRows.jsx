// KPI row for the HR and Super Admin dashboards.
// It uses the same KpiCard design as the Employee Dashboard: three equal cards
// in one row, each with a small icon, a big value and a short hint.
import { CalendarDaysIcon, Clock3Icon, UsersIcon } from 'lucide-react'
import { useSession } from '@/features/auth/useSession'
import { useListLeavesQuery } from '@/features/leave/leaveApi'
import { KpiCard } from './KpiCard'

// All current employees: the sum of the per-department counts.
function countEmployees(departments) {
  let total = 0
  for (const department of departments) {
    total = total + department.count
  }
  return total
}

// HR and Super Admin: pending leave, company attendance and workforce size.
export function OrganisationKpiRow({ data }) {
  const { can } = useSession()
  const canLeave = can('leave:view')

  // Same query arguments as the sections below, so RTK Query shares one answer.
  const leaves = useListLeavesQuery({ status: 'pending', limit: 5 }, { skip: !canLeave })

  let leaveValue = '—'
  let leaveHint = 'Requests waiting for a decision'
  if (!canLeave) {
    leaveHint = 'Leave is not available'
  } else if (leaves.isLoading) {
    leaveHint = 'Loading…'
  } else if (leaves.isError) {
    leaveHint = 'Could not load'
  } else if (leaves.data) {
    const pending = leaves.data.meta.total
    leaveValue = String(pending)
    if (pending === 0) {
      leaveHint = 'No pending requests'
    } else if (pending === 1) {
      leaveHint = 'Request waiting for a decision'
    } else {
      leaveHint = 'Requests waiting for a decision'
    }
  }

  const today = data.todayAttendance
  let todayValue = '—'
  let todayHint = 'Attendance is not available'
  if (today) {
    todayValue = String(today.clockedIn)
    todayHint = today.stillWorking + ' still working · ' + today.finished + ' finished'
  }

  const departments = data.employeesByDepartment
  let employeesValue = '—'
  let employeesHint = 'Employee list is not available'
  if (departments) {
    employeesValue = String(countEmployees(departments))
    if (departments.length === 0) {
      employeesHint = 'No department data yet'
    } else if (departments.length === 1) {
      employeesHint = 'Active or on leave · 1 department'
    } else {
      employeesHint = 'Active or on leave · ' + departments.length + ' departments'
    }
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
      <KpiCard title="Pending leave" value={leaveValue} hint={leaveHint} icon={CalendarDaysIcon} surface="amber" />
      <KpiCard title="Clocked in today" value={todayValue} hint={todayHint} icon={Clock3Icon} surface="sage" />
      <KpiCard title="Current employees" value={employeesValue} hint={employeesHint} icon={UsersIcon} surface="glacier" />
    </div>
  )
}
