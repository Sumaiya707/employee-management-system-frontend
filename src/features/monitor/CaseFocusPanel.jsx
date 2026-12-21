// One case, in detail: what PeopleDesk found (evidence), an explanation, the
// next steps the user may take, and what happened so far (history).
//
// Everything here is READ from the backend. Buttons only PREPARE a form; the
// form itself is sent only after the user confirms (CaseActionForm).
import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { Link, useNavigate } from 'react-router'
import { ArrowLeftIcon, BellRingIcon, CalendarPlusIcon, CircleCheckIcon, InfoIcon, Loader2Icon, SparklesIcon } from 'lucide-react'
import { ErrorState, LoadingRows } from '@/components/QueryState'
import { Section } from '@/components/Section'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { NativeSelect } from '@/components/ui/input'
import { useGetFollowUpsQuery } from '@/features/aiTasks/aiTasksApi'
import { useSession } from '@/features/auth/useSession'
import { useGetLeaveBalancesQuery } from '@/features/leave/leaveApi'
import { suggestLeaveType } from '@/features/leave/leaveSuggestion'
import { normalizeError } from '@/lib/apiError'
import { formatDate, formatDateTime } from '@/lib/format'
import { dataScope, hasPermission } from '@/lib/permissions'
import { CaseActionForm } from './CaseActionForm'
import { monitorApi, useExplainMonitorCaseMutation, useGetMonitorCaseQuery, useLazyPrepareMonitorActionQuery } from './monitorApi'
import { ACTION_LABELS, CASE_STATUS, DAY_ACTIONS, HISTORY_LABELS, ITEM_STATE, OUTCOME_LABELS, caseSubject, isUnapprovedReviewCase, labelOf, readable, urgencyLabel } from './monitorLabels'

// Who acts on each kind of problem (shown to people who only follow it).
const WHO_ACTS = {
  missing_clock_out: 'the employee',
  no_attendance: 'the employee',
  missing_contact: 'the employee',
  correction_review_overdue: 'HR',
  leave_review_overdue: 'the leave reviewer',
  missing_date_of_birth: 'HR',
  no_roster: 'HR',
}

const CONTACT_FIELD_LABELS = { address: 'Present address', emergencyContact: 'Emergency contact' }

// Extra facts from the case's details (dates, factual waiting time, missing fields).
function detailRows(item) {
  const details = item.details || {}
  const rows = []
  if (details.startDate) {
    rows.push({ label: 'Leave', text: formatDate(details.startDate) + (details.endDate && details.endDate !== details.startDate ? ' – ' + formatDate(details.endDate) : '') })
  }
  if (details.excessSickLeave) {
    rows.push({ label: 'Sick leave', text: 'Asks for more days than the sick leave balance' })
  }
  const ageing =
    item.reviewAgeing ||
    (details.waitingWorkingDays !== undefined
      ? { submittedOn: item.since, waitingWorkingDays: details.waitingWorkingDays }
      : null)
  if (ageing) {
    const submittedOn = ageing.submittedOn || item.since
    if (submittedOn) {
      rows.push({ label: 'Submitted', text: formatDate(submittedOn) })
    }
    if (ageing.waitingWorkingDays !== null && ageing.waitingWorkingDays !== undefined) {
      rows.push({
        label: 'Waiting',
        text: ageing.waitingWorkingDays + ' working day' + (ageing.waitingWorkingDays === 1 ? '' : 's'),
      })
    }
  }
  if (Array.isArray(details.fields) && details.fields.length > 0) {
    rows.push({ label: 'Missing', text: details.fields.map((field) => CONTACT_FIELD_LABELS[field] || readable(field)).join(', ') })
  }
  return rows
}

function Evidence({ item }) {
  const rows = detailRows(item)
  const days = item.items.filter((entry) => entry.date)
  return (
    <div className="space-y-3">
      <dl className="grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[auto_1fr]">
        <dt className="text-muted-foreground">About</dt>
        <dd className="font-medium text-foreground">{caseSubject(item)}</dd>
        <dt className="text-muted-foreground">First found</dt>
        <dd className="text-foreground">{formatDateTime(item.firstSeenAt)}</dd>
        <dt className="text-muted-foreground">Last checked</dt>
        <dd className="text-foreground">{formatDateTime(item.lastSeenAt)}</dd>
        {rows.map((row) => (
          <div key={row.label} className="contents">
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd className="text-foreground">{row.text}</dd>
          </div>
        ))}
      </dl>
      {isUnapprovedReviewCase(item) ? (
        <p className="text-[13px] text-muted-foreground">
          PeopleDesk is showing this request for review based on how long it has waited. This is an internal check, not a company deadline or policy.
        </p>
      ) : null}
      {days.length > 0 ? (
        <ul className="divide-y rounded-md border">
          {days.map((entry) => {
            const state = ITEM_STATE[entry.state] || { label: readable(entry.state), variant: 'neutral' }
            return (
              <li key={entry.date} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                <span className="font-medium text-foreground">{formatDate(entry.date)}</span>
                <span className="flex flex-wrap items-center gap-2">
                  {entry.outcome ? <span className="text-[13px] text-muted-foreground">{labelOf(OUTCOME_LABELS, entry.outcome)}</span> : null}
                  <Badge variant={state.variant}>{state.label}</Badge>
                </span>
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}

function Explanation({ caseId }) {
  const [explain, explainState] = useExplainMonitorCaseMutation()
  const result = explainState.data

  if (explainState.isLoading) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
        <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
        Writing an explanation…
      </p>
    )
  }
  if (!result) {
    return (
      <div className="space-y-2">
        <Button variant="outline" size="sm" onClick={() => explain(caseId)}>
          <SparklesIcon aria-hidden="true" />
          Explain this problem
        </Button>
        {explainState.isError ? (
          <p role="alert" className="text-[13px] text-danger">
            {normalizeError(explainState.error).message}
          </p>
        ) : null}
      </div>
    )
  }
  return (
    <div className="space-y-3 text-sm">
      <Badge variant={result.source === 'ai' ? 'accent' : 'neutral'}>{result.source === 'ai' ? 'Written by AI from PeopleDesk facts' : 'PeopleDesk explanation'}</Badge>
      <p className="text-foreground">{result.summary}</p>
      {result.whyItMatters ? (
        <p>
          <span className="font-medium text-foreground">Why it matters: </span>
          <span className="text-muted-foreground">{result.whyItMatters}</span>
        </p>
      ) : null}
      {result.nextStep ? (
        <p>
          <span className="font-medium text-foreground">Next step: </span>
          <span className="text-muted-foreground">{result.nextStep}</span>
        </p>
      ) : null}
      {result.notice ? <p className="text-[13px] text-muted-foreground">{result.notice}</p> : null}
    </div>
  )
}

// ---------- attendance problems only the employee can fix (E1, E2) ----------

// What the employee does next, in plain words.
const EMPLOYEE_NEXT_STEP = {
  missing_clock_out: 'send a correction request with the time they really clocked out.',
  no_attendance: 'send a correction request if they worked, or contact HR if they were away.',
}

// "Remind them" for people who can send attendance reminders (Needs Attention).
// The reminder list comes from the existing follow-ups data (GET /api/ai-tasks/follow-ups),
// which the backend gives only to people who may send reminders, with only the people
// they may remind. So nothing is shown when that request is refused, or when this
// employee is not in the list for this kind of problem now (for example: they already
// sent a correction, or the days are outside the reminder period).
function ReminderHint({ item }) {
  const { user } = useSession()
  const scope = dataScope(user)
  // The same rule that shows the follow-ups section in MonitorPage.jsx; the backend checks again.
  const canFollowUp = (scope === 'all' || scope === 'department') && hasPermission(user, 'attendance:view')
  const followUps = useGetFollowUpsQuery(undefined, { skip: !canFollowUp })

  if (!canFollowUp || !followUps.data || !item.employee) {
    return null
  }
  // This employee's row in the list of the matching topic ("missing_clock_out" or "no_attendance").
  let row = null
  for (const topic of followUps.data.topics) {
    if (topic.topic === item.rule) {
      for (const person of topic.people) {
        if (person.employeeId === item.employee.id) {
          row = person
        }
      }
    }
  }
  if (!row) {
    return null
  }
  let sectionName = 'Employee follow-ups'
  if (followUps.data.group === 'team') {
    sectionName = 'Team follow-ups'
  }

  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
      <BellRingIcon className="size-4 shrink-0" aria-hidden="true" />
      <span>You can remind them in</span>
      <Link to="/ai-work-coordinator?tab=needs-attention#follow-ups" className="font-medium text-accent hover:underline">
        Needs Attention → {sectionName}
      </Link>
      {row.remindedToday ? <Badge variant="neutral">Reminded today</Badge> : null}
    </p>
  )
}

// The year of the open days, when they are all in one year (balances are per
// year). Otherwise undefined: the backend then uses this year.
function balanceYear(dates) {
  const years = [...new Set(dates.map((date) => date.slice(0, 4)))]
  return years.length === 1 ? Number(years[0]) : undefined
}

// "No attendance" (E2), for HR and Department Heads: if the employee was away,
// which leave type fits, from their own balances. Only a suggestion: PeopleDesk
// cannot know whether they worked, and only the employee can send the request.
function LeaveSuggestion({ item }) {
  const { user } = useSession()
  const scope = dataScope(user)
  // The same scope as GET /api/leaves/balances; the backend checks again.
  const canSeeBalances = (scope === 'all' || scope === 'department') && hasPermission(user, 'leave:view')
  const openDays = item.items.filter((entry) => entry.state === 'open' && entry.date).map((entry) => entry.date)
  const skip = !canSeeBalances || !item.employee || openDays.length === 0
  const balances = useGetLeaveBalancesQuery(
    { employeeId: item.employee ? item.employee.id : undefined, year: balanceYear(openDays) },
    { skip: skip },
  )

  // Nothing to suggest, or the balances cannot be read: the rest of the panel still works.
  if (skip || balances.isError) {
    return null
  }
  if (balances.isLoading) {
    return <LoadingRows rows={1} className="mt-3" />
  }

  const days = openDays.length
  const suggestion = suggestLeaveType(balances.data ? balances.data.balances : [], days)
  const dayText = days === 1 ? '1 open day' : days + ' open days'

  return (
    <div className="mt-3 rounded-md border bg-muted/30 p-3 text-sm">
      <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <CalendarPlusIcon className="size-3.5" aria-hidden="true" />
        If they were away: suggest applying for leave
      </p>
      {suggestion ? (
        <>
          <p className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className="font-medium text-foreground">{suggestion.balance.name}</span>
            <Badge variant={suggestion.balance.isPaid ? 'success' : 'neutral'}>{suggestion.balance.isPaid ? 'Paid' : 'Unpaid'}</Badge>
            <span className="text-[13px] text-muted-foreground">for {dayText}</span>
          </p>
          <p className="mt-0.5 text-[13px] text-muted-foreground">{suggestion.reason}</p>
        </>
      ) : (
        <p className="mt-1.5 text-[13px] text-muted-foreground">No active leave type has enough days left for {dayText}. Talk to them about it.</p>
      )}
      <p className="mt-2 text-xs text-muted-foreground">
        From PeopleDesk balances. The employee chooses the leave type and sends the request from My Work; the balance is checked again then.
      </p>
    </div>
  )
}

// Who acts next and what they do, for people who follow the problem but cannot fix it.
function EmployeeNextStep({ item }) {
  let who = 'the employee'
  if (item.employee) {
    who = item.employee.name
  }
  return (
    <div>
      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>
          You can follow this problem here. The next step is for <span className="font-medium text-foreground">{who}</span>: {EMPLOYEE_NEXT_STEP[item.rule]}
        </span>
      </p>
      {item.rule === 'no_attendance' ? <LeaveSuggestion item={item} /> : null}
      <ReminderHint item={item} />
    </div>
  )
}

// The reason a prepare request was refused, in the backend's own plain words.
function refusalText(error) {
  const problem = normalizeError(error)
  const fieldErrors = Object.values(problem.fieldErrors || {})
  return fieldErrors.length > 0 ? fieldErrors[0] : problem.message
}

function Actions({ item }) {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const openDays = item.items.filter((entry) => entry.state === 'open' && entry.date).map((entry) => entry.date)
  const [chosenDay, setDay] = useState(openDays[0] || '')
  // After the case is reloaded, the chosen day may no longer be open: use the first open one.
  const day = openDays.includes(chosenDay) ? chosenDay : openDays[0] || ''
  const [prepare, prepareState] = useLazyPrepareMonitorActionQuery()
  const [form, setForm] = useState(null) // the prepared form being filled in
  const [guidance, setGuidance] = useState(null)
  const [pendingAction, setPendingAction] = useState('')

  if (item.status !== 'open' && item.status !== 'in_progress') {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <CircleCheckIcon className="size-4 text-success" aria-hidden="true" />
        This case is closed. Nothing needs to be done.
      </p>
    )
  }
  // The leave request was already decided (or cancelled) after this case was last
  // checked: nothing to decide here. The case closes at its next check.
  if (item.leaveStatusNow) {
    let what = 'was ' + item.leaveStatusNow
    if (item.leaveStatusNow === 'cancelled') {
      what = 'was cancelled by the employee'
    }
    if (item.leaveStatusNow === 'missing') {
      what = 'no longer exists'
    }
    return (
      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        This leave request is no longer waiting for a decision: it {what}. Nothing needs to be done here. PeopleDesk marks this case as closed when it checks it again.
      </p>
    )
  }
  if (!item.canAct) {
    // An open attendance problem the employee fixes: say who and how (and, for
    // people who send reminders, where to remind them). An "in progress" case is
    // already waiting for a decision, so it keeps the general line below.
    if (item.status === 'open' && EMPLOYEE_NEXT_STEP[item.rule]) {
      return <EmployeeNextStep item={item} />
    }
    return (
      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        You can follow this problem here. The next step is for {WHO_ACTS[item.rule] || 'someone else'}.
      </p>
    )
  }

  // Only the actions PeopleDesk can prepare (see ACTION_LABELS).
  const actions = item.actions.filter((action) => ACTION_LABELS[action])
  if (actions.length === 0) {
    return (
      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        PeopleDesk has no prepared step for this problem yet.
      </p>
    )
  }

  const usesDays = actions.some((action) => DAY_ACTIONS.includes(action))
  if (usesDays && openDays.length === 0) {
    // Say exactly what is waiting when it is the user's own correction request.
    const correctionWaiting = item.items.some((entry) => entry.outcome === 'correction_pending')
    return (
      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {correctionWaiting
          ? 'Your attendance correction request has been submitted. It is waiting for HR to review. Nothing else is needed from you now.'
          : 'A request for these days is already waiting for a decision. Nothing else is needed from you now.'}
      </p>
    )
  }

  // The button text, with the chosen day for actions about one day,
  // e.g. "Request an attendance correction (3 Dec 2026)".
  function buttonText(action) {
    const label = labelOf(ACTION_LABELS, action)
    if (DAY_ACTIONS.includes(action) && day) {
      return label + ' (' + formatDate(day) + ')'
    }
    return label
  }

  async function handleAction(action) {
    setGuidance(null)
    setPendingAction(action)
    const result = await prepare({ id: item.id, action: action, date: DAY_ACTIONS.includes(action) ? day : undefined })
    setPendingAction('')
    // Check for an error first: after a refused request, result.data can still
    // hold an OLDER form for the same day, which must never be shown again.
    if (result.isError) {
      // The case may have changed (for example a request was already sent):
      // load it again so the page shows the real situation. The reason is shown below.
      dispatch(monitorApi.util.invalidateTags(['MonitorCase']))
      return
    }
    const prepared = result.data
    if (prepared.kind === 'open_page' && prepared.link) {
      navigate(prepared.link)
    } else if (prepared.kind === 'guidance') {
      setGuidance(prepared)
    } else {
      setForm(prepared)
    }
  }

  return (
    <div className="space-y-3">
      {item.noDefaultAction ? (
        <p className="rounded-md bg-muted/60 px-3 py-2 text-[13px] text-muted-foreground">
          PeopleDesk cannot know why no attendance was recorded. Choose what fits: a correction if you worked, leave if you were away.
        </p>
      ) : null}

      {usesDays && openDays.length > 1 ? (
        <label className="flex flex-col gap-1.5 text-sm sm:max-w-xs">
          <span className="font-medium text-foreground">Day</span>
          <NativeSelect value={day} onChange={(event) => setDay(event.target.value)}>
            {openDays.map((date) => (
              <option key={date} value={date}>
                {formatDate(date)}
              </option>
            ))}
          </NativeSelect>
        </label>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {actions.map((action, index) => (
          <Button
            key={action}
            size="sm"
            variant={index === 0 && !item.noDefaultAction ? 'default' : 'outline'}
            disabled={prepareState.isFetching}
            onClick={() => handleAction(action)}
          >
            {pendingAction === action ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
            {buttonText(action)}
          </Button>
        ))}
      </div>

      {prepareState.isError && !prepareState.isFetching ? (
        <p role="alert" className="text-[13px] text-danger">
          {refusalText(prepareState.error)}
        </p>
      ) : null}

      {guidance ? (
        <ul className="list-disc space-y-1 rounded-md bg-muted/60 py-2 pr-3 pl-8 text-[13px] text-muted-foreground">
          {guidance.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : null}

      {form ? <CaseActionForm prepared={form} monitorCase={item} onClose={() => setForm(null)} /> : null}
    </div>
  )
}

function History({ item }) {
  return (
    <div className="space-y-4">
      <ol className="space-y-2">
        {item.history
          .slice()
          .reverse()
          .map((entry, index) => (
            <li key={index} className="flex gap-3 text-sm">
              <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-muted-foreground/60" />
              <span className="min-w-0">
                <span className="text-foreground">{labelOf(HISTORY_LABELS, entry.event)}</span>
                {entry.note ? <span className="text-muted-foreground"> · {entry.note}</span> : null}
                <span className="block text-xs text-muted-foreground">{formatDateTime(entry.at)}</span>
              </span>
            </li>
          ))}
      </ol>
      {item.previousCases.length > 0 ? (
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-muted-foreground">This problem happened before</p>
          <ul className="space-y-1 text-sm">
            {item.previousCases.map((previous) => {
              const status = CASE_STATUS[previous.status] || { label: readable(previous.status), variant: 'neutral' }
              return (
                <li key={previous.id} className="flex flex-wrap items-center gap-2">
                  <Link to={'/ai-work-coordinator/' + previous.id} className="text-foreground underline-offset-4 hover:underline">
                    {formatDate(previous.since)} – {formatDate(previous.closedAt)}
                  </Link>
                  <Badge variant={status.variant}>{status.label}</Badge>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

export function CaseFocusPanel({ caseId }) {
  const caseQuery = useGetMonitorCaseQuery(caseId)
  const item = caseQuery.data

  let content
  if (caseQuery.isLoading) {
    content = <LoadingRows rows={6} />
  } else if (caseQuery.isError) {
    content = <ErrorState error={caseQuery.error} onRetry={caseQuery.refetch} />
  } else {
    const status = CASE_STATUS[item.status] || { label: readable(item.status), variant: 'neutral' }
    const urgency = urgencyLabel(item)
    content = (
      <>
        <div className="px-4 py-4 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={status.variant} dot>
              {status.label}
            </Badge>
            {urgency ? <Badge variant="outline">{urgency}</Badge> : null}
          </div>
          <h2 className="mt-2 text-lg font-semibold text-foreground">{item.title}</h2>
          <p className="mt-0.5 text-[13px] text-muted-foreground">Since {formatDate(item.since)}</p>
        </div>
        <Section title="What PeopleDesk found" inset>
          <Evidence item={item} />
        </Section>
        <Section title="Explanation" inset>
          <Explanation key={item.id} caseId={item.id} />
        </Section>
        <Section title="What you can do" inset>
          <Actions key={item.id} item={item} />
        </Section>
        <Section title="History" inset>
          <History item={item} />
        </Section>
      </>
    )
  }

  return (
    <Card className="overflow-hidden">
      {/* On small screens the list is hidden while a case is open. */}
      <div className="border-b px-2 py-1.5 lg:hidden">
        <Button asChild variant="ghost" size="sm">
          <Link to="/ai-work-coordinator?tab=needs-attention">
            <ArrowLeftIcon aria-hidden="true" />
            All problems
          </Link>
        </Button>
      </div>
      {content}
    </Card>
  )
}
