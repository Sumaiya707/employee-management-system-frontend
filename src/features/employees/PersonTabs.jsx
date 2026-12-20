// The pages about ONE employee: Employee details | Salary | Payroll history.
// Only for HR and the Super Admin with payroll:view. The backend checks again
// (for example, HR can never open the salary of HR staff).
//   current  "details", "salary" or "payroll"; leave it out on any other page
import { Link } from 'react-router'
import { useSession } from '@/features/auth/useSession'
import { cn } from '@/lib/utils'

export function PersonTabs({ employeeId, current }) {
  const { can, user } = useSession()
  if (!can('payroll:view') || !['super_admin', 'hr'].includes(user.role.key)) {
    return null
  }

  const tabs = []
  if (can('employees:view')) {
    tabs.push({ key: 'details', label: 'Employee details', to: '/employees/' + employeeId })
  }
  tabs.push({ key: 'salary', label: 'Salary', to: '/salaries/' + employeeId })
  tabs.push({ key: 'payroll', label: 'Payroll history', to: '/salaries/' + employeeId + '?view=payroll' })

  return (
    <nav aria-label="Pages about this employee" className="mb-6 flex flex-wrap gap-x-6 border-b">
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          to={tab.to}
          aria-current={tab.key === current ? 'page' : undefined}
          className={cn(
            '-mb-px border-b-2 pb-2.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
            tab.key === current ? 'border-accent text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  )
}
