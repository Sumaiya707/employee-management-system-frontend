// Main purpose: Shows the employee's job details in one short line.
// One line with the person's job details, in the dashboard header under the greeting.
//   employee  data.me.employee (null when no employee record is linked)
import { Link } from 'react-router'
import { EmploymentStatusBadge } from '@/components/StatusBadges'
import { useSession } from '@/features/auth/useSession'
import { EMPLOYMENT_TYPE_LABELS, formatDate, labelFor } from '@/lib/format'

export function EmploymentLine({ employee }) {
  // Permission check decides whether the profile link is shown.
  const { can } = useSession()
  // Explain when the account has no linked employee record.
  // কোনো employee record না থাকলে ব্যাখ্যা দেখানো হয়।
  if (!employee) {
    return <p className="text-sm text-muted-foreground">No employee record is linked to your account.</p>
  }

  // Build the employee details line from the available job fields.
  // শুধু উপলব্ধ ফিল্ডগুলো যোগ হয়; কোনোটি খালি থাকলে সেটি বাদ পড়ে।
  const details = ['ID #' + employee.employeeCode]
  if (employee.designation) {
    details.push(employee.designation.name)
  }
  details.push(labelFor(EMPLOYMENT_TYPE_LABELS, employee.employmentType))
  details.push('Joined ' + formatDate(employee.joiningDate))

  // ব্যাডজ ও প্রোফাইল লিংক একই লাইনে বসে।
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
