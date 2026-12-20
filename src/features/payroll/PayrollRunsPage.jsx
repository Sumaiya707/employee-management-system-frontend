// Payroll (GET /api/payroll/runs): the payrolls in progress as cards, and the
// finalised ones as a list per year.
// HR sees the payroll of Employees and Department Heads; the Super Admin also
// sees the payroll of HR staff (the backend decides).
import { ChevronRightIcon, PlusIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useSession } from '@/features/auth/useSession'
import { formatDate, formatMonth, formatTaka } from '@/lib/format'
import { CreateRunDialog } from './CreateRunDialog'
import { GROUP_LABELS, nextStepText, peopleText } from './payrollLabels'
import { useListPayrollRunsQuery } from './payrollApi'
import { RunProgress } from './RunProgress'
import { RunStatusBadge } from './RunStatusBadge'

// One payroll that is not finalised yet.
function OpenRunCard({ run }) {
  const { can, isSuperAdmin } = useSession()
  return (
    <Card className="flex flex-col gap-5 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-semibold">{formatMonth(run.month)}</h3>
          <p className="text-[13px] text-muted-foreground">
            {GROUP_LABELS[run.group]} · {peopleText(run.totals.people)}
          </p>
        </div>
        <RunStatusBadge status={run.status} />
      </div>
      <RunProgress status={run.status} />
      <p className="text-sm">{nextStepText(run, can('payroll:manage'), isSuperAdmin)}</p>
      <div className="mt-auto flex items-end justify-between gap-4 border-t pt-4">
        <div>
          <p className="text-xs text-muted-foreground">Net total</p>
          <p className="text-lg font-semibold tabular-nums">{formatTaka(run.totals.net)}</p>
        </div>
        <Button asChild>
          <Link to={'/payroll/' + run.id}>Open payroll</Link>
        </Button>
      </div>
    </Card>
  )
}

// One finalised payroll: the whole row is a link.
function FinalisedRow({ run }) {
  return (
    <li>
      <Link
        to={'/payroll/' + run.id}
        className="flex items-center gap-4 px-5 py-3 hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">{formatMonth(run.month)}</span>
          <span className="block text-xs text-muted-foreground">
            {GROUP_LABELS[run.group]} · {peopleText(run.totals.people)}
          </span>
        </span>
        <Badge variant={run.peoplePaid >= run.peopleToPay ? 'success' : 'warning'}>
          {run.peoplePaid >= run.peopleToPay ? 'Everyone paid' : run.peoplePaid + ' of ' + run.peopleToPay + ' paid'}
        </Badge>
        <span className="hidden text-[13px] text-muted-foreground md:block">Finalised on {formatDate(run.finalisedAt)}</span>
        <span className="text-right text-sm font-medium tabular-nums md:w-32">{formatTaka(run.totals.net)}</span>
        <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </Link>
    </li>
  )
}

// All finalised payrolls, one block per year.
function FinalisedSection({ runs }) {
  const years = []
  for (const run of runs) {
    const year = run.month.slice(0, 4)
    if (!years.includes(year)) {
      years.push(year)
    }
  }
  return (
    <section>
      <h2 className="text-base font-semibold">Finalised</h2>
      <p className="mt-1 mb-3 text-[13px] text-muted-foreground">Approved and locked. Open a payroll to record who was paid.</p>
      <Card className="overflow-hidden">
        {years.map((year) => (
          <div key={year}>
            <h3 className="border-b bg-muted/40 px-5 py-2 text-[13px] font-medium">{year}</h3>
            <ul className="divide-y border-b">
              {runs
                .filter((run) => run.month.startsWith(year))
                .map((run) => (
                  <FinalisedRow key={run.id} run={run} />
                ))}
            </ul>
          </div>
        ))}
      </Card>
    </section>
  )
}

export default function PayrollRunsPage() {
  const { can } = useSession()
  const runs = useListPayrollRunsQuery()
  const [isCreating, setIsCreating] = useState(false)

  let content
  if (runs.isLoading) {
    content = (
      <Card>
        <LoadingRows />
      </Card>
    )
  } else if (runs.isError) {
    content = (
      <Card>
        <ErrorState error={runs.error} onRetry={runs.refetch} />
      </Card>
    )
  } else if (runs.data.length === 0) {
    content = (
      <Card>
        <EmptyState title="No payroll yet" text="Create the payroll of a month that is over." />
      </Card>
    )
  } else {
    const openRuns = runs.data.filter((run) => run.status !== 'finalised')
    const finalisedRuns = runs.data.filter((run) => run.status === 'finalised')
    content = (
      <div className="flex flex-col gap-8">
        <section>
          <h2 className="mb-3 text-base font-semibold">In progress</h2>
          {openRuns.length === 0 ? <p className="text-sm text-muted-foreground">Every payroll is finalised.</p> : null}
          <div className="grid gap-4 xl:grid-cols-2">
            {openRuns.map((run) => (
              <OpenRunCard key={run.id} run={run} />
            ))}
          </div>
        </section>
        {finalisedRuns.length > 0 ? <FinalisedSection runs={finalisedRuns} /> : null}
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title="Payroll"
        description="HR prepares the payroll of a month, and a Super Admin approves it."
        actions={
          can('payroll:manage') ? (
            <Button onClick={() => setIsCreating(true)}>
              <PlusIcon aria-hidden="true" />
              New payroll
            </Button>
          ) : null
        }
      />
      {content}
      <CreateRunDialog open={isCreating} onOpenChange={setIsCreating} />
    </>
  )
}
