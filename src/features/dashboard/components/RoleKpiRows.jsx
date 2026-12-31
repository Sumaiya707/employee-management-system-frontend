
 // Shows company-level KPI cards for HR and Super Admin dashboards.

import { Clock3Icon, UsersIcon } from 'lucide-react'
import { KpiCard } from './KpiCard'

// Adds the employee count of every department to get the total number of employees.****************
// department-এর count যোগ করে মোট কর্মী বের করা হয়।
function countEmployees(departments) {
  let total = 0
// Goes through each department one by one.
  for (const department of departments) {   
    total = total + department.count
  }

  return total
}

// Builds the attendance and employee KPI cards.
// lead is optional and is used for the Super Admin decision card.
export function OrganisationKpiRow({ data, lead = null }) {

  // Get today's attendance data.
  // আজকের attendance না থাকলে "—" ও unavailable hint।
  const today = data.todayAttendance

  let todayValue = '—'
  let todayHint = 'Attendance is not available'
 // Checks if today's attendance information exists.*******************************
  if (today) {
    todayValue = String(today.clockedIn)
    todayHint = today.stillWorking + ' still working · ' + today.finished + ' finished'
  }

  // Get department data and calculate the total employees.*********************
  // department-এর জন্য মোট কর্মী ও department সংখ্যা হিসাব করা হয়।
  const departments = data.employeesByDepartment

  // ডেটা না থাকলে "—" দেখায়।
  let employeesValue = '—'
  let employeesHint = 'Employee list is not available'
 // Checks if department information exists.*************************
  if (departments) {
    employeesValue = String(countEmployees(departments))

    if (departments.length === 0) {  // Checks how many departments are available to show the correct hint.
      employeesHint = 'No department data yet'
    } else if (departments.length === 1) {
      employeesHint = 'Active or on leave · 1 department'
    } else {
      employeesHint = 'Active or on leave · ' + departments.length + ' departments'
    }
  }

  // Show the KPI cards in one row.
  // If a lead card is provided, make space for three cards.
  return (
    <div className={lead ? 'grid grid-cols-1 gap-5 sm:grid-cols-3' : 'grid grid-cols-1 gap-5 sm:grid-cols-2'}>
      {lead}

      <KpiCard
        title="Clocked in today "      // The heading displayed at the top of the card.
        value={todayValue}           // The main number displayed in the card.
        hint={todayHint}            // The small supporting text below the number.
        icon={Clock3Icon}          // Clock icon displayed on the card.
        surface="sage"            // Selects the sage visual style for this card.
      />

      <KpiCard
        title="Current employees"
        value={employeesValue}
        hint={employeesHint}
        icon={UsersIcon}
        surface="glacier"
      />
    </div>
  )
}
