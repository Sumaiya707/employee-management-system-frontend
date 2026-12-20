// The current salary and the full salary history of ONE employee.
// Shared by the HR / Super Admin page (EmployeeSalaryPage) and My Salary
// (MySalaryPage), so both show salaries in exactly the same way.
//
// details  = the backend answer: { employee, currentMonth, currentSalary, history }
// onCorrect(record) = optional. When given (HR / Super Admin), every active record
//                     gets a "Correct" button. My Salary does not pass it.
import { PencilIcon } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '@/components/QueryState'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { SALARY_CHANGE_TYPE_LABELS, formatDate, formatMonth, formatTaka, labelFor } from '@/lib/format'
import { cn } from '@/lib/utils'

// "Basic ৳30,000 · House Rent ৳15,000 · Medical ৳3,000"
function amountsText(record) {
  let text = 'Basic ' + formatTaka(record.basicSalary)
  for (const allowance of record.allowances) {
    text = text + ' · ' + allowance.name + ' ' + formatTaka(allowance.amount)
  }
  return text
}

// The first payroll that pays a record. A raise that was entered late is paid
// from a later payroll; the months before it are then paid as arrears.
function firstPayrollText(record) {
  const month = formatMonth(record.firstPayrollMonth)
  if (record.firstPayrollMonth > record.effectiveMonth) {
    return 'First used in the ' + month + ' payroll. The months before it are paid as arrears.'
  }
  return 'First used in the ' + month + ' payroll.'
}

// The badge of a history entry:
//   superseded            → "Replaced" (kept only as history)
//   the current salary    → "Current"
//   active, future month  → "Upcoming"
//   active, earlier month → "Earlier"
function StatusBadge({ record, details }) {
  if (record.status === 'superseded') {
    return <Badge variant="neutral">Replaced</Badge>
  }
  if (details.currentSalary && details.currentSalary.id === record.id) {
    return <Badge variant="success">Current</Badge>
  }
  if (record.effectiveMonth > details.currentMonth) {
    return <Badge variant="accent">Upcoming</Badge>
  }
  return <Badge variant="outline">Earlier</Badge>
}

// "+৳5,000" or "−৳2,000" compared with the salary before; nothing for the first one.
function Difference({ amount }) {
  if (amount === null || amount === 0) {
    return null
  }
  if (amount > 0) {
    return <p className="text-[13px] text-success tabular-nums">+{formatTaka(amount)}</p>
  }
  return <p className="text-[13px] text-danger tabular-nums">−{formatTaka(-amount)}</p>
}

function CurrentSalaryCard({ details }) {
  const current = details.currentSalary

  // The next planned change. The history is sorted newest month first, so the
  // last upcoming record found is the nearest one.
  let upcoming = null
  for (const record of details.history) {
    if (record.status === 'active' && record.effectiveMonth > details.currentMonth) {
      upcoming = record
    }
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Current salary</CardTitle>
          <CardDescription>What applies in {formatMonth(details.currentMonth)}, per month.</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {current ? (
          <>
            <div className="grid gap-x-10 gap-y-5 md:grid-cols-[14rem_minmax(0,28rem)]">
              <div>
                <p className="text-xs text-muted-foreground">Gross salary</p>
                <p className="mt-1 text-3xl font-semibold tabular-nums">{formatTaka(current.grossSalary)}</p>
                <p className="mt-1 text-[13px] text-muted-foreground">Since {formatMonth(current.effectiveMonth)}</p>
              </div>
              <dl className="divide-y text-sm">
                <div className="flex justify-between gap-4 py-2">
                  <dt>Basic salary</dt>
                  <dd className="tabular-nums">{formatTaka(current.basicSalary)}</dd>
                </div>
                {current.allowances.map((allowance) => (
                  <div key={allowance.name} className="flex justify-between gap-4 py-2">
                    <dt>{allowance.name}</dt>
                    <dd className="tabular-nums">{formatTaka(allowance.amount)}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <p className="text-[13px] text-muted-foreground">{firstPayrollText(current)}</p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">No salary applies to this month yet.</p>
        )}
        {upcoming ? (
          <Alert variant="neutral">
            From {formatMonth(upcoming.effectiveMonth)}, the gross salary changes to {formatTaka(upcoming.grossSalary)}.
          </Alert>
        ) : null}
      </CardContent>
    </Card>
  )
}

// One record of the history.
//   difference  compared with the salary before it, or null
function HistoryEntry({ record, details, difference, onCorrect }) {
  const isReplaced = record.status === 'superseded'
  const isCurrent = details.currentSalary !== null && details.currentSalary.id === record.id

  return (
    <li className="relative border-l pb-6 pl-6 last:pb-0">
      {/* The dot on the line. */}
      <span className={cn('absolute top-1 -left-[6.5px] size-3 rounded-full border-2 border-card', isCurrent ? 'bg-accent' : 'bg-border')} aria-hidden="true" />
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div className={cn('min-w-0 flex-1 basis-60', isReplaced && 'text-muted-foreground')}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium">From {formatMonth(record.effectiveMonth)}</span>
            <StatusBadge record={record} details={details} />
          </div>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            {labelFor(SALARY_CHANGE_TYPE_LABELS, record.changeType)} · Entered {formatDate(record.createdAt)}
            {record.createdBy ? ' by ' + record.createdBy : ''}
          </p>
          <p className="mt-1.5 text-[13px]">{amountsText(record)}</p>
          {isReplaced ? null : <p className="text-[13px] text-muted-foreground">{firstPayrollText(record)}</p>}
          {record.note ? <p className="mt-1 text-[13px] break-words">“{record.note}”</p> : null}
        </div>
        <div className="sm:text-right">
          <p className={cn('font-semibold tabular-nums', isReplaced && 'font-normal text-muted-foreground line-through')}>{formatTaka(record.grossSalary)}</p>
          <Difference amount={difference} />
          {/* Only an active record can be corrected. */}
          {onCorrect && !isReplaced ? (
            <Button variant="row" size="sm" className="mt-1 -ml-3 sm:-mr-3 sm:ml-0" onClick={() => onCorrect(record)}>
              <PencilIcon aria-hidden="true" />
              Correct
            </Button>
          ) : null}
        </div>
      </div>
    </li>
  )
}

function HistoryCard({ details, onCorrect }) {
  // Replaced (wrong) records are hidden at first.
  const [showReplaced, setShowReplaced] = useState(false)
  const activeRecords = details.history.filter((record) => record.status === 'active')
  const replacedCount = details.history.length - activeRecords.length
  const shownRecords = showReplaced ? details.history : activeRecords

  // The gross salary compared with the active record before it (the next one in
  // the list, because the newest month comes first).
  function differenceOf(record) {
    const index = activeRecords.indexOf(record)
    if (index === -1 || index === activeRecords.length - 1) {
      return null
    }
    return record.grossSalary - activeRecords[index + 1].grossSalary
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Salary history</CardTitle>
          <CardDescription>Newest month first. Nothing is ever deleted: a correction replaces a wrong record.</CardDescription>
        </div>
        {replacedCount > 0 ? (
          <Button variant="outline" size="sm" aria-expanded={showReplaced} onClick={() => setShowReplaced(!showReplaced)}>
            {showReplaced ? 'Hide replaced' : 'Show replaced (' + replacedCount + ')'}
          </Button>
        ) : null}
      </CardHeader>
      {details.history.length === 0 ? (
        <EmptyState title="No salary records yet" text="Salary records will appear here." />
      ) : (
        <CardContent>
          <ul className="ml-1.5">
            {shownRecords.map((record) => (
              <HistoryEntry key={record.id} record={record} details={details} difference={differenceOf(record)} onCorrect={onCorrect} />
            ))}
          </ul>
        </CardContent>
      )}
    </Card>
  )
}

export function SalaryDetails({ details, onCorrect }) {
  return (
    <div className="flex flex-col gap-6">
      <CurrentSalaryCard details={details} />
      <HistoryCard details={details} onCorrect={onCorrect} />
    </div>
  )
}
