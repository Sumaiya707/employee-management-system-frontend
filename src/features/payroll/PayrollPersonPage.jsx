// One person in a payroll (GET /api/payroll/runs/:id/lines/:lineId): the problems,
// the calculation, every day of the month and the manual adjustments.
// While the payroll is a draft, HR solves the problems here.
import { ArrowLeftIcon, ChevronLeftIcon, ChevronRightIcon, PlusIcon } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { ErrorState, LoadingBlock } from '@/components/QueryState'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useSession } from '@/features/auth/useSession'
import { PersonTabs } from '@/features/employees/PersonTabs'
import { formatDate, formatDateTime, formatMonth, formatTaka } from '@/lib/format'
import { AddAdjustmentDialog, RemoveAdjustmentDialog } from './AdjustmentDialogs'
import { DaysCard } from './DaysCard'
import { PayBreakdown } from './PayBreakdown'
import { useGetPayrollLineQuery, useGetPayrollRunQuery } from './payrollApi'
import { RunStatusBadge } from './RunStatusBadge'

// Where HR solves a problem (null = on this page).
function problemLink(code, employeeId) {
  if (code === 'missing_salary') {
    return { to: '/salaries/' + employeeId, text: 'Open salary' }
  }
  if (code === 'missing_last_working_day') {
    return { to: '/employees/' + employeeId + '/edit', text: 'Edit employee' }
  }
  if (code === 'pending_leave') {
    return { to: '/leave?status=pending', text: 'Open leave requests' }
  }
  if (code === 'incomplete_attendance') {
    return { to: '/attendance?view=records', text: 'Open attendance' }
  }
  return null
}

function ProblemAlert({ issue, employeeId }) {
  const link = problemLink(issue.code, employeeId)
  return (
    <Alert variant="danger">
      <span className="min-w-0">
        {issue.message}
        {link ? (
          <Link to={link.to} className="ml-2 font-medium underline underline-offset-4">
            {link.text}
          </Link>
        ) : null}
      </span>
    </Alert>
  )
}

function AdjustmentsCard({ runId, line, canPrepare }) {
  const [isAdding, setIsAdding] = useState(false)
  // The adjustment being removed, or null.
  const [removing, setRemoving] = useState(null)

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Adjustments</CardTitle>
          <CardDescription>Manual additions and deductions. The employee sees the reason on the payslip.</CardDescription>
        </div>
        {canPrepare ? (
          <Button variant="outline" size="sm" onClick={() => setIsAdding(true)}>
            <PlusIcon aria-hidden="true" />
            Add
          </Button>
        ) : null}
      </CardHeader>
      <CardContent>
        {line.adjustments.length === 0 ? <p className="text-sm text-muted-foreground">No adjustments.</p> : null}
        <ul className="divide-y">
          {line.adjustments.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
              <div className="min-w-0">
                <p className={item.removedAt ? 'text-muted-foreground line-through' : 'font-medium'}>
                  {item.type === 'addition' ? '+ ' : '− '}
                  {formatTaka(item.amount)} · {item.reason}
                </p>
                <p className="text-xs text-muted-foreground">
                  Added by {item.by} · {formatDateTime(item.at)}
                </p>
                {item.removedAt ? (
                  <p className="text-xs text-muted-foreground">
                    Removed by {item.removedBy} · {formatDateTime(item.removedAt)}: {item.removeReason}
                  </p>
                ) : null}
              </div>
              {canPrepare && !item.removedAt ? (
                <Button variant="row-danger" size="sm" onClick={() => setRemoving(item)}>
                  Remove
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      </CardContent>
      <AddAdjustmentDialog open={isAdding} onOpenChange={setIsAdding} runId={runId} lineId={line.id} />
      <RemoveAdjustmentDialog adjustment={removing} onClose={() => setRemoving(null)} runId={runId} lineId={line.id} />
    </Card>
  )
}

// Every decision HR made about a day, with the reason.
function DecisionsCard({ reviews }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Decisions about days</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-3">
          {reviews.map((review) => (
            <li key={review.date + review.at} className="text-sm">
              <span className="font-medium">{formatDate(review.date)}</span>{' '}
              <Badge variant={review.decision === 'paid' ? 'success' : 'danger'}>{review.decision === 'paid' ? 'Paid' : 'Deducted'}</Badge>
              <span className="block text-[13px]">“{review.reason}”</span>
              <span className="block text-xs text-muted-foreground">
                {review.by} · {formatDateTime(review.at)}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

// One "Previous" / "Next" button; line = that person, or undefined at the end.
function StepButton({ runId, line, label, children }) {
  if (!line) {
    return (
      <Button variant="outline" size="icon" disabled aria-label={label}>
        {children}
      </Button>
    )
  }
  return (
    <Button variant="outline" size="icon" asChild>
      <Link to={'/payroll/' + runId + '/people/' + line.id} aria-label={label + ': ' + line.employeeName} title={line.employeeName}>
        {children}
      </Link>
    </Button>
  )
}

export default function PayrollPersonPage() {
  const { runId, lineId } = useParams()
  const { can } = useSession()
  const query = useGetPayrollLineQuery({ runId: runId, lineId: lineId })
  // The whole payroll: its status, and who comes before and after this person.
  const run = useGetPayrollRunQuery(runId)

  const backLink = (
    <Link to={'/payroll/' + runId} className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground">
      <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
      Back to the payroll
    </Link>
  )

  // currentData (not data): while the next person loads, never show the last one.
  const line = query.currentData
  if (!line && !query.isError) {
    return (
      <>
        {backLink}
        <LoadingBlock />
      </>
    )
  }
  if (query.isError) {
    return (
      <>
        {backLink}
        <ErrorState error={query.error} onRetry={query.refetch} />
      </>
    )
  }

  let previousLine
  let nextLine
  if (run.data) {
    const position = run.data.lines.findIndex((item) => item.id === lineId)
    previousLine = run.data.lines[position - 1]
    nextLine = run.data.lines[position + 1]
  }

  const canPrepare = can('payroll:manage') && line.isEditable
  // The adjustments that count (not the removed ones).
  const activeAdjustments = line.adjustments.filter((item) => !item.removedAt)
  let description = 'Payroll ' + formatMonth(line.month) + ' · ID ' + line.employeeCode
  if (line.designation) {
    description = description + ' · ' + line.designation
  }

  return (
    <>
      <PageHeader
        title={line.employeeName}
        description={description}
        badges={run.data ? <RunStatusBadge status={run.data.status} /> : null}
        actions={
          <>
            <StepButton runId={runId} line={previousLine} label="Previous person">
              <ChevronLeftIcon aria-hidden="true" />
            </StepButton>
            <StepButton runId={runId} line={nextLine} label="Next person">
              <ChevronRightIcon aria-hidden="true" />
            </StepButton>
          </>
        }
      >
        {backLink}
      </PageHeader>
      <PersonTabs employeeId={line.employeeId} />

      <div className="flex flex-col gap-5">
        {line.issues.map((issue) => (
          <ProblemAlert key={issue.code + issue.message} issue={issue} employeeId={line.employeeId} />
        ))}
        {line.warnings.map((warning) => (
          <Alert key={warning} variant="warning">
            {warning}
          </Alert>
        ))}

        <div className="grid items-start gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Calculation</CardTitle>
            </CardHeader>
            <CardContent>
              <PayBreakdown pay={line} adjustments={activeAdjustments} />
            </CardContent>
          </Card>
          <AdjustmentsCard key={line.id} runId={runId} line={line} canPrepare={canPrepare} />
        </div>

        {/* key: another person starts with nothing ticked. */}
        <DaysCard key={line.id} runId={runId} line={line} canPrepare={canPrepare} />
        {line.dayReviews.length > 0 ? <DecisionsCard reviews={line.dayReviews} /> : null}
      </div>
    </>
  )
}
