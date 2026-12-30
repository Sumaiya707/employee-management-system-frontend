// Main purpose: shows the head of a department, with its name or as a badge.
// Who leads a department, for the employee details and My Personnel Information
// (GET /api/departments/:id; needs departments:view).
//   department  { id, name } or null (a company-level person has no department)
//   employeeId  the person whose page this is
import { Link } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { useSession } from '@/features/auth/useSession'
import { fullName } from '@/lib/format'
import { useGetDepartmentQuery } from './departmentsApi'

// The department from the backend. Nothing is loaded without a department or
// without the permission.
function useDepartmentOf(department) {
  const { can } = useSession()
  let id = null
  if (department) {
    id = department.id
  }
  return useGetDepartmentQuery(id, { skip: id === null || !can('departments:view') })
}

// The head's name. linkToHead = the name opens the head's employee details
// (only for users who may open them: HR and the Super Admin).
export function DepartmentHeadName({ department, employeeId, linkToHead = false }) {
  // Loads the department to find its current head.
  const query = useDepartmentOf(department)

  // Shows a short message while loading or when there is no head.
  if (!department) {
    return <span className="text-muted-foreground">No department</span>
  }
  if (query.isLoading) {
    return <span className="text-muted-foreground">Loading…</span>
  }
  if (!query.data) {
    return <span className="text-muted-foreground">Could not be loaded</span>
  }

  // Shows the head's name, a link or "Leads this department" for the head themselves.
  const head = query.data.head
  if (!head) {
    return <span className="text-muted-foreground">No Department Head assigned</span>
  }
  if (head.id === employeeId) {
    return 'Leads this department'
  }
  if (linkToHead) {
    return (
      <Link to={'/employees/' + head.id} className="text-accent underline-offset-4 hover:underline">
        {fullName(head)}
      </Link>
    )
  }
  return fullName(head)
}

// "Head of Multimedia", only when this person leads their department.
export function DepartmentHeadBadge({ department, employeeId }) {
  // Hides the badge unless this employee leads the department.
  const query = useDepartmentOf(department)
  if (!query.data || !query.data.head || query.data.head.id !== employeeId) {
    return null
  }
  return <Badge variant="accent">Head of {query.data.name}</Badge>
}
