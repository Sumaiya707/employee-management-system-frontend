import { Badge } from '@/components/ui/badge'
import { RUN_STATUS } from './payrollLabels'

// The status of a payroll run as a coloured badge.
export function RunStatusBadge({ status }) {
  const info = RUN_STATUS[status]
  return (
    <Badge variant={info.variant} dot>
      {info.label}
    </Badge>
  )
}
