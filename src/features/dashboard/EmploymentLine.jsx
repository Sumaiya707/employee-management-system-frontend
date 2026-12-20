// One line with the person's job details, in the dashboard header under the greeting.
//   employee  data.me.employee (null when no employee record is linked)
import { Link } from 'react-router'
import { EmploymentStatusBadge } from '@/components/StatusBadges'
import { useSession } from '@/features/auth/useSession'
import { EMPLOYMENT_TYPE_LABELS, formatDate, labelFor } from '@/lib/format'

export function EmploymentLine({ employee }) {
  const { can } = useSession()
  if (!employee) {
    return <p className="text-sm text-muted-foreground">No employee record is linked to your account.</p>
  }

  const details = ['ID #' + employee.employeeCode]
  if (employee.designation) {
    details.push(employee.designation.name)
  }
  details.push(labelFor(EMPLOYMENT_TYPE_LABELS, employee.employmentType))
  details.push('Joined ' + formatDate(employee.joiningDate))

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
      <span>{details.join(' · ')}</span>
      {/* currentStatus shows "On leave" automatically during approved leave. */}
      <EmploymentStatusBadge status={employee.currentStatus} />
      {can('profile:view') ? (
        <Link to="/profile" className="text-accent underline-offset-4 hover:underline">
          My information
        </Link>
      ) : null}
    </div>
  )
}
