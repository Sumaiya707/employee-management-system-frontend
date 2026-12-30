// Main purpose: Shows organisation-level KPI cards for HR and Super Admin dashboards.
// KPI row for the HR and Super Admin dashboards.
// It uses the same KpiCard design as the Employee Dashboard: equal cards in one
// row, each with a small icon, a big value and a short hint.
// Pending leave is not a small card here: HR keeps its actionable "To do" card,
// and the Super Admin puts "Waiting for your decision" in the first slot.
import { Clock3Icon, UsersIcon } from 'lucide-react'
import { KpiCard } from './KpiCard'

// All current employees: the sum of the per-department counts.
function countEmployees(departments) {
  let total = 0
  for (const department of departments) {
    total = total + department.count
  }
  return total
}

// HR and Super Admin: company attendance and workforce size.
// lead: optional panel shown in the first slot (the Super Admin's decision panel).
export function OrganisationKpiRow({ data, lead = null }) {
  // Build the clocked-in card from attendance totals when available.
  const today = data.todayAttendance
  let todayValue = '—'
  let todayHint = 'Attendance is not available'
  if (today) {
    todayValue = String(today.clockedIn)
    todayHint = today.stillWorking + ' still working · ' + today.finished + ' finished'
  }

  // Sum department counts for the current employees card.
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
    <div className={lead ? 'grid grid-cols-1 gap-5 sm:grid-cols-3' : 'grid grid-cols-1 gap-5 sm:grid-cols-2'}>
      {lead}
      <KpiCard title="Clocked in today" value={todayValue} hint={todayHint} icon={Clock3Icon} surface="sage" />
      <KpiCard title="Current employees" value={employeesValue} hint={employeesHint} icon={UsersIcon} surface="glacier" />
    </div>
  )
}
