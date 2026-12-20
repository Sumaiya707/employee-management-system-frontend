// One employee's pay in the monthly payrolls of the last year (HR and Super Admin).
// Every row opens the calculation of that month.
import { ChevronRightIcon } from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatMonth, formatTaka } from '@/lib/format'
import { useGetPayrollHistoryQuery } from './payrollApi'
import { RunStatusBadge } from './RunStatusBadge'

export function PayrollHistory({ employeeId }) {
  const history = useGetPayrollHistoryQuery(employeeId)

  let content
  if (history.isLoading) {
    content = <LoadingRows />
  } else if (history.isError) {
    content = <ErrorState error={history.error} onRetry={history.refetch} />
  } else if (history.data.length === 0) {
    content = <EmptyState title="No payroll yet" text="This employee was not in a payroll of the last 12 payroll months." />
  } else {
    content = (
      <ul className="divide-y border-t">
        {history.data.map(({ runId, status, line }) => (
          <li key={line.id}>
            <Link
              to={'/payroll/' + runId + '/people/' + line.id}
              className="flex items-center gap-4 px-5 py-3 hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{formatMonth(line.month)}</span>
                <span className="block text-xs text-muted-foreground">
                  Earned {formatTaka(line.earnedSalary)} · Additions {formatTaka(line.arrearsTotal + line.additionsTotal)} · Deductions{' '}
                  {formatTaka(line.absenceDeduction + line.deductionsTotal)}
                </span>
                {/* Phones: the status under the month. */}
                <span className="mt-1 block sm:hidden">
                  <RunStatusBadge status={status} />
                </span>
              </span>
              <span className="hidden sm:block">
                <RunStatusBadge status={status} />
              </span>
              <span className="text-right text-sm font-semibold tabular-nums sm:w-28">{formatTaka(line.netSalary)}</span>
              <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-4">
        <div>
          <CardTitle>Payroll history</CardTitle>
          <CardDescription>Net salary in the last 12 payroll months. An amount can still change until its payroll is finalised.</CardDescription>
        </div>
      </CardHeader>
      {content}
    </Card>
  )
}
