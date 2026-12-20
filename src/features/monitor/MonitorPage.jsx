// AI Work Coordinator: /ai-work-coordinator and /ai-work-coordinator/:caseId
//
// One sidebar item for the work that used to be split between AI Monitor and
// AI Tasks. Two role-aware sections:
//
//   Needs Attention   pending correction requests, pending leave requests,
//                     follow-ups, then other verified problems (Monitor cases)
//   My Work           the person's own attendance problems and correction
//                     requests, plus their own leave requests
//
// PeopleDesk checks permissions, scope and records. AI only explains a case or
// drafts a correction/reminder when requested; a person confirms every action,
// and the backend checks again at that moment.
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { ChevronRightIcon } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { UserAvatar } from '@/components/UserAvatar'
import { LeaveStatusBadge } from '@/components/StatusBadges'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { SegmentedTabs } from '@/components/ui/tabs'
import { AiTaskSection } from '@/features/aiTasks/AiTaskSection'
import { CorrectionReviewSection } from '@/features/aiTasks/CorrectionReviewSection'
import { FixAttendanceSection } from '@/features/aiTasks/FixAttendanceSection'
import { FollowUpSection } from '@/features/aiTasks/FollowUpSection'
import { useGetPendingCorrectionsQuery } from '@/features/aiTasks/aiTasksApi'
import { useSession } from '@/features/auth/useSession'
import { RecentLeaveList } from '@/features/leave/RecentLeaveList'
import { useListLeavesQuery } from '@/features/leave/leaveApi'
import { INBOX_QUERY, leavesToDecide } from '@/features/leave/leaveInboxList'
import { useOwnEmployee } from '@/features/profile/useOwnEmployee'
import { myLeavePath } from '@/config/navigation'
import { formatDate, fullName } from '@/lib/format'
import { dataScope, hasPermission } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import { CaseFocusPanel } from './CaseFocusPanel'
import { useListMonitorCasesQuery } from './monitorApi'
import { groupCases } from './monitorLabels'
import { ProblemStream } from './ProblemStream'

// One short sentence about the active cases.
function summaryText(groups) {
  const needs = groups.needsYou.length
  const waiting = groups.waiting.length
  if (needs === 0 && waiting === 0) {
    return 'No open problems right now.'
  }
  const parts = []
  if (needs > 0) {
    parts.push(needs === 1 ? '1 problem needs you' : needs + ' problems need you')
  }
  if (waiting > 0) {
    parts.push(waiting + ' waiting on others')
  }
  return parts.join(' · ') + '.'
}

// A pending correction or leave request is shown in its own section above, so
// the Monitor case for the same request is left out of "Other verified problems".
// Only the verified H1/H2 review cases carry these request IDs (refId).
// The sets are null when the pending data is unavailable; then cases stay visible.
function withoutPendingRequestCases(cases, pendingCorrectionIds, pendingLeaveIds) {
  return cases.filter((item) => {
    if (!item.refId) {
      return true
    }
    if (item.rule === 'correction_review_overdue' && pendingCorrectionIds && pendingCorrectionIds.has(item.refId)) {
      return false
    }
    if (item.rule === 'leave_review_overdue' && pendingLeaveIds && pendingLeaveIds.has(item.refId)) {
      return false
    }
    return true
  })
}

function OtherVerifiedProblems({ caseId, pendingCorrectionIds, pendingLeaveIds, waitingForPending }) {
  const active = useListMonitorCasesQuery('active')
  const closed = useListMonitorCasesQuery('closed')

  // Wait for the pending-request lists before filtering, so a case is never
  // shown and then removed. A failed pending query leaves the cases unfiltered.
  if (waitingForPending) {
    return (
      <Card>
        <LoadingRows rows={5} />
      </Card>
    )
  }
  if (active.isLoading) {
    return (
      <Card>
        <LoadingRows rows={5} />
      </Card>
    )
  }
  if (active.isError) {
    return (
      <Card>
        <ErrorState error={active.error} onRetry={active.refetch} />
      </Card>
    )
  }

  const visibleActive = withoutPendingRequestCases(active.data, pendingCorrectionIds, pendingLeaveIds)
  const groups = groupCases(visibleActive, closed.data || [])
  const hasNothing = visibleActive.length === 0 && closed.isSuccess && closed.data.length === 0

  // No cases at all: say so (never show sample cases).
  if (hasNothing && !caseId) {
    return (
      <Card>
        <EmptyState
          title="No other verified problems"
          text="PeopleDesk checks attendance, leave requests, profiles and payroll. Problems not already listed above appear here with the next step."
        />
      </Card>
    )
  }

  // "Recently resolved" while the closed cases load or fail (the rest still works).
  let resolvedState = null
  if (closed.isLoading) {
    resolvedState = <LoadingRows rows={2} className="p-3" />
  } else if (closed.isError) {
    resolvedState = <ErrorState error={closed.error} onRetry={closed.refetch} className="py-6" />
  }

  return (
    <div className="space-y-4">
      <p className={cn('text-sm text-muted-foreground', caseId && 'hidden lg:block')} role="status">
        {summaryText(groups)}
      </p>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        {/* The list. On small screens it is hidden while a case is open. */}
        <Card className={cn('px-1 py-4', caseId && 'hidden lg:block')}>
          <ProblemStream groups={groups} selectedId={caseId} resolvedState={resolvedState} />
        </Card>

        {caseId ? (
          <CaseFocusPanel key={caseId} caseId={caseId} />
        ) : (
          <Card className="hidden lg:block">
            <EmptyState title="Choose a problem" text="Select a problem on the left to see the evidence, an explanation and what you can do." />
          </Card>
        )}
      </div>
    </div>
  )
}

function leaveDates(leave) {
  const start = formatDate(leave.startDate)
  if (leave.endDate === leave.startDate) {
    return start
  }
  return start + ' – ' + formatDate(leave.endDate)
}

// Pending leave requests in the user's scope. The list only points to the
// existing Leave inbox: approvals and rejections stay on the Leave page.
function PendingLeaveSection({ leaves, ownEmployeeId, hideExcess }) {
  const requests = leaves.data
    ? leavesToDecide(leaves.data.items, ownEmployeeId).filter((leave) => !(hideExcess && leave.isExcess))
    : []

  return (
    <AiTaskSection
      id="leave-requests"
      title="Leave requests waiting for a decision"
      count={leaves.data ? requests.length : null}
      hint="PeopleDesk lists pending requests in your scope. Open the Leave page to approve or reject."
      action={
        <Button asChild variant="outline" size="sm">
          <Link to="/leave?view=inbox">
            Open Leave inbox
            <ChevronRightIcon aria-hidden="true" />
          </Link>
        </Button>
      }
    >
      <Card className="overflow-hidden">
        {leaves.isLoading ? <LoadingRows rows={3} /> : null}
        {leaves.isError ? <ErrorState error={leaves.error} onRetry={leaves.refetch} /> : null}
        {leaves.data && requests.length === 0 ? (
          <EmptyState title="No leave requests waiting" text="Requests in your scope that need a decision appear here." className="py-8" />
        ) : null}
        {requests.length > 0 ? (
          <ul className="divide-y">
            {requests.map((leave) => (
              <li key={leave.id}>
                <Link
                  to="/leave?view=inbox"
                  className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset sm:px-5"
                >
                  <UserAvatar person={leave.employee} />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className="truncate text-sm font-medium">{leave.employee ? fullName(leave.employee) : 'Employee'}</span>
                      {leave.employee ? <span className="text-xs text-muted-foreground">#{leave.employee.employeeCode}</span> : null}
                    </span>
                    <span className="mt-0.5 block text-[13px] text-muted-foreground">
                      {leave.leaveTypeName} · {leaveDates(leave)} · {leave.days} {leave.days === 1 ? 'day' : 'days'}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center justify-end gap-2">
                    <LeaveStatusBadge status={leave.status} />
                    <span className="hidden text-xs font-medium text-accent sm:inline">Review in Leave</span>
                    <ChevronRightIcon className="size-4 text-muted-foreground" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </Card>
    </AiTaskSection>
  )
}

function NeedsAttentionView({ caseId, canReview, canReviewLeave, canFollowUp, ownEmployeeId, departmentScope }) {
  // These existing queries also feed the duplicate check below (RTK Query
  // shares the pending-correction request with CorrectionReviewSection).
  const pendingCorrections = useGetPendingCorrectionsQuery(undefined, { skip: !canReview })
  const pendingLeaves = useListLeavesQuery(INBOX_QUERY, { skip: !canReviewLeave, refetchOnFocus: true })

  const correctionsReady = !canReview || pendingCorrections.isSuccess || pendingCorrections.isError
  const leavesReady = !canReviewLeave || pendingLeaves.isSuccess || pendingLeaves.isError
  const waitingForPending = !correctionsReady || !leavesReady

  // Include every pending request returned, including the user's own and the
  // Department Head's hidden excess requests: those still have a Monitor case
  // that must not appear as a second item under "Other verified problems".
  const pendingCorrectionIds =
    canReview && pendingCorrections.isSuccess && pendingCorrections.data
      ? new Set(pendingCorrections.data.map((item) => item.id))
      : null
  const pendingLeaveIds =
    canReviewLeave && pendingLeaves.isSuccess && pendingLeaves.data
      ? new Set(pendingLeaves.data.items.map((item) => item.id))
      : null

  return (
    <div className="space-y-10">
      {canReview ? <CorrectionReviewSection /> : null}
      {canReviewLeave ? (
        <PendingLeaveSection leaves={pendingLeaves} ownEmployeeId={ownEmployeeId} hideExcess={departmentScope} />
      ) : null}
      {canFollowUp ? <FollowUpSection /> : null}
      <AiTaskSection
        id="other-verified-problems"
        title="Other verified problems"
        hint="Found by PeopleDesk checks, not AI. Requests already listed above are not repeated here."
      >
        <OtherVerifiedProblems
          caseId={caseId}
          pendingCorrectionIds={pendingCorrectionIds}
          pendingLeaveIds={pendingLeaveIds}
          waitingForPending={waitingForPending}
        />
      </AiTaskSection>
    </div>
  )
}

// The person's own Leave page: Department Heads use /my-leave, HR uses the
// "My leave" view on /leave, and Employees use /leave (which is their own).
function ownLeavePath(user, scope) {
  if (scope === 'all') {
    return '/leave?view=mine'
  }
  return myLeavePath(user)
}

function requestLeavePath(basePath) {
  return basePath + (basePath.includes('?') ? '&' : '?') + 'new=1'
}

function MyWorkView({ canFixOwn, canOwnLeave, canRequestLeave, ownEmployeeId, user, scope }) {
  const leavePath = ownLeavePath(user, scope)

  return (
    <div className="space-y-10">
      {canFixOwn ? <FixAttendanceSection /> : null}
      {canOwnLeave ? (
        <AiTaskSection
          id="my-leave"
          title="My leave requests"
          hint="Your own requests and their statuses. Only you can see them here; your reviewer decides on the Leave page."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <Link to={leavePath}>Open My Leave</Link>
              </Button>
              {canRequestLeave ? (
                <Button asChild size="sm">
                  <Link to={requestLeavePath(leavePath)}>Request leave</Link>
                </Button>
              ) : null}
            </div>
          }
        >
          <Card className="px-4 py-2 sm:px-5">
            <RecentLeaveList
              params={{ employeeId: ownEmployeeId, sort: '-createdAt' }}
              emptyTitle="No leave requests yet"
              emptyText="Requests you submit appear here with their status."
            />
          </Card>
        </AiTaskSection>
      ) : null}
    </div>
  )
}

export default function MonitorPage() {
  const { caseId } = useParams()
  const navigate = useNavigate()
  const { user, can, isSuperAdmin } = useSession()
  const [searchParams] = useSearchParams()
  const scope = dataScope(user)
  const own = useOwnEmployee()

  // The same capability checks as before; the backend checks every request again.
  const canReview = scope === 'all' && hasPermission(user, 'attendance:manage')
  const canReviewLeave =
    (scope === 'all' || scope === 'department') && hasPermission(user, 'leave:approve') && hasPermission(user, 'leave:view')
  const canFollowUp = (scope === 'all' || scope === 'department') && hasPermission(user, 'attendance:view')
  const canSeeNeedsAttention = scope === 'all' || scope === 'department'

  // My Work needs a linked employee record, never role-name guessing. The Super
  // Admin has no personal workspace even if an old role configuration differs.
  const ownEmployeeId = own.employee ? own.employee.id : null
  const canFixOwn = !isSuperAdmin && hasPermission(user, 'attendance:clock')
  const canOwnLeave = !isSuperAdmin && can('leave:view')
  const canMyWork = !isSuperAdmin && Boolean(ownEmployeeId) && (canFixOwn || canOwnLeave)
  const canRequestLeave = canOwnLeave && can('leave:request')

  // Wait for the profile check (not for Super Admin, who has no My Work), so the
  // tab list does not appear and disappear. A failed profile check still counts
  // as settled and simply offers no My Work.
  const ownSettled = own.known || !own.isLoading
  const waitingForAccess = !isSuperAdmin && !ownSettled

  const options = []
  if (canSeeNeedsAttention) {
    options.push({ value: 'needs-attention', label: 'Needs Attention' })
  }
  if (canMyWork) {
    options.push({ value: 'my-work', label: 'My Work' })
  }

  const defaultTab = canSeeNeedsAttention ? 'needs-attention' : canMyWork ? 'my-work' : null
  const requestedTab = searchParams.get('tab')
  let shownTab = options.some((option) => option.value === requestedTab) ? requestedTab : defaultTab
  // Opening a case always shows Needs Attention; it belongs to that section.
  if (caseId && canSeeNeedsAttention) {
    shownTab = 'needs-attention'
  }

  // The tab is in the address, so links, reloads and Back work. Choosing a
  // different section closes an open case.
  function changeTab(next) {
    navigate(next === 'my-work' ? '/ai-work-coordinator?tab=my-work' : '/ai-work-coordinator?tab=needs-attention')
  }

  return (
    <div className="mx-auto w-full max-w-[1200px]">
      <PageHeader
        title="AI Work Coordinator"
        description="Requests and verified problems in your scope. PeopleDesk checks records and permissions; AI only explains or drafts when you ask. You decide."
      />

      {waitingForAccess ? (
        <Card>
          <LoadingRows rows={5} />
        </Card>
      ) : null}

      {!waitingForAccess && options.length === 0 ? (
        <Card>
          <EmptyState
            title="No work available"
            text="Your account has no employee record or work sections yet. Ask HR if you think this is wrong."
          />
        </Card>
      ) : null}

      {!waitingForAccess && options.length > 0 ? (
        <>
          <SegmentedTabs label="AI Work Coordinator sections" options={options} value={shownTab} onChange={changeTab} className="mb-6" />

          {shownTab === 'needs-attention' && canSeeNeedsAttention ? (
            <NeedsAttentionView
              caseId={caseId}
              canReview={canReview}
              canReviewLeave={canReviewLeave}
              canFollowUp={canFollowUp}
              ownEmployeeId={ownEmployeeId}
              departmentScope={scope === 'department'}
            />
          ) : null}

          {shownTab === 'my-work' && canMyWork ? (
            <MyWorkView
              canFixOwn={canFixOwn}
              canOwnLeave={canOwnLeave}
              canRequestLeave={canRequestLeave}
              ownEmployeeId={ownEmployeeId}
              user={user}
              scope={scope}
            />
          ) : null}
        </>
      ) : null}
    </div>
  )
}
