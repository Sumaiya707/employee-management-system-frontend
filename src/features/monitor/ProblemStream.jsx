// The list of problems on the left of AI Monitor, in three groups:
//
//   Needs you          open cases this user can act on
//   Waiting on others  every other active case they can see (someone else acts,
//                      or a request is already waiting for a decision)
//   Recently resolved  closed cases (resolved, expired, no longer applies)
//
// The backend decides which cases a user may see and whether they can act
// (canAct). This file only sorts them into groups.
import { Link } from 'react-router'
import { ChevronRightIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { CASE_STATUS, caseSubject, isUnapprovedReviewCase, readable } from './monitorLabels'

// A short line under the title: when it was closed, how many days, factual
// waiting time for review cases, or since when.
function caseHint(item) {
  if (item.closedAt) {
    return 'Closed ' + formatDate(item.closedAt)
  }
  if (isUnapprovedReviewCase(item)) {
    const ageing = item.reviewAgeing
    const parts = []
    if (ageing.waitingWorkingDays !== null && ageing.waitingWorkingDays !== undefined) {
      parts.push('Waiting ' + ageing.waitingWorkingDays + ' working day' + (ageing.waitingWorkingDays === 1 ? '' : 's'))
    }
    const submittedOn = ageing.submittedOn || item.since
    if (submittedOn) {
      parts.push('Submitted ' + formatDate(submittedOn))
    }
    if (parts.length > 0) {
      return parts.join(' · ')
    }
  }
  const days = item.items.length
  if (item.rule === 'missing_clock_out' || item.rule === 'no_attendance' || item.rule === 'no_roster') {
    return days === 1 ? '1 day' : days + ' days'
  }
  return 'Since ' + formatDate(item.since)
}

const SEVERITY_DOT = {
  attention: 'bg-danger',
  review: 'bg-chart-3 dark:bg-warning',
  info: 'bg-muted-foreground/60',
}

function CaseRow({ item, isSelected }) {
  const status = CASE_STATUS[item.status] || { label: readable(item.status), variant: 'neutral' }
  return (
    <li>
      <Link
        to={'/ai-work-coordinator/' + item.id}
        aria-current={isSelected ? 'page' : undefined}
        className={cn(
          'flex items-start gap-3 rounded-md px-3 py-2.5 transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
          isSelected && 'bg-accent-soft hover:bg-accent-soft',
        )}
      >
        <span aria-hidden="true" className={cn('mt-1.5 size-2 shrink-0 rounded-full', SEVERITY_DOT[item.severity] || SEVERITY_DOT.info)} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-foreground">{item.title}</span>
          <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">
            {caseSubject(item)} · {caseHint(item)}
          </span>
        </span>
        <Badge variant={status.variant} className="mt-0.5 shrink-0">
          {status.label}
        </Badge>
        <ChevronRightIcon aria-hidden="true" className="mt-1 size-4 shrink-0 text-muted-foreground" />
      </Link>
    </li>
  )
}

function CaseGroup({ title, description, cases, selectedId, emptyText }) {
  return (
    <section aria-label={title}>
      <div className="mb-1 flex items-baseline justify-between gap-2 px-3">
        <h2 className="text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">{title}</h2>
        <span className="text-xs text-muted-foreground">{cases.length}</span>
      </div>
      {description ? <p className="mb-1 px-3 text-xs text-muted-foreground">{description}</p> : null}
      {cases.length === 0 ? (
        <p className="px-3 py-2 text-[13px] text-muted-foreground">{emptyText}</p>
      ) : (
        <ul className="space-y-0.5">
          {cases.map((item) => (
            <CaseRow key={item.id} item={item} isSelected={item.id === selectedId} />
          ))}
        </ul>
      )}
    </section>
  )
}

// resolvedState: shown instead of "Recently resolved" while closed cases are
// loading or could not be loaded (the active groups still work).
export function ProblemStream({ groups, selectedId, resolvedState }) {
  return (
    <div className="space-y-6">
      <CaseGroup title="Needs you" cases={groups.needsYou} selectedId={selectedId} emptyText="Nothing needs your action right now." />
      <CaseGroup
        title="Waiting on others"
        description="Someone else acts, or a request is already waiting for a decision."
        cases={groups.waiting}
        selectedId={selectedId}
        emptyText="Nothing is waiting on others."
      />
      {resolvedState ? (
        <section aria-label="Recently resolved">
          <h2 className="mb-1 px-3 text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">Recently resolved</h2>
          {resolvedState}
        </section>
      ) : (
        <CaseGroup title="Recently resolved" cases={groups.resolved} selectedId={selectedId} emptyText="No problems have been closed yet." />
      )}
    </div>
  )
}
