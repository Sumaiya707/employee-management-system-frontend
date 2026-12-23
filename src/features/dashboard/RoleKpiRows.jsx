// KPI rows for the HR, Super Admin and Department Head dashboards.
// They use the same KpiCard design as the Employee Dashboard: four equal cards
// in one row, each with a small icon, a big value and a short hint.
import { CalendarCheckIcon, CalendarDaysIcon, Clock3Icon, SparklesIcon, UsersIcon } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { useSession } from '@/features/auth/useSession'
import { useListLeavesQuery } from '@/features/leave/leaveApi'
import { useListMonitorCasesQuery } from '@/features/monitor/monitorApi'
import { groupCases } from '@/features/monitor/monitorLabels'
import { cn } from '@/lib/utils'

// All current employees: the sum of the per-department counts.
function countEmployees(departments) {
  let total = 0
  for (const department of departments) {
    total = total + department.count
  }
  return total
}

function KpiCard({ title, value, hint, icon: Icon, tone = 'bg-accent-soft text-accent-soft-foreground' }) {
  return (
    <Card className="flex h-full min-w-0 flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-small font-medium text-muted-foreground">{title}</p>
        <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg', tone)} aria-hidden="true">
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-3 font-display text-2xl leading-none font-semibold tracking-[-0.02em] text-foreground tabular-nums">{value}</p>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{hint}</p>
    </Card>
  )
}

// HR and Super Admin: pending leave, company attendance, workforce size and the
// AI Work Coordinator cases that need this user's attention.
export function OrganisationKpiRow({ data }) {
  const { can } = useSession()
  const canLeave = can('leave:view')

  // Same query arguments as the sections below, so RTK Query shares one answer.
  const leaves = useListLeavesQuery({ status: 'pending', limit: 5 }, { skip: !canLeave })
  const activeCases = useListMonitorCasesQuery('active')

  let leaveValue = '—'
  let leaveHint = 'Requests waiting for a decision'
  if (!canLeave) {
    leaveHint = 'Leave is not available'
  } else if (leaves.isLoading) {
    leaveHint = 'Loading…'
  } else if (leaves.isError) {
    leaveHint = 'Could not load'
  } else if (leaves.data) {
    const pending = leaves.data.meta.total
    leaveValue = String(pending)
    if (pending === 0) {
      leaveHint = 'No pending requests'
    } else if (pending === 1) {
      leaveHint = 'Request waiting for a decision'
    } else {
      leaveHint = 'Requests waiting for a decision'
    }
  }

  const today = data.todayAttendance
  let todayValue = '—'
  let todayHint = 'Attendance is not available'
  if (today) {
    todayValue = String(today.clockedIn)
    todayHint = today.stillWorking + ' still working · ' + today.finished + ' finished'
  }

  const departments = data.employeesByDepartment
  let employeesValue = '—'
  let employeesHint = 'Employee list is not available'
  if (departments) {
    employeesValue = String(countEmployees(departments))
    if (departments.length === 0) {
      employeesHint = 'No department data yet'
    } else if (departments.length === 1) {
      employeesHint = 'Active or on leave · 1 department'
    } else {
      employeesHint = 'Active or on leave · ' + departments.length + ' departments'
    }
  }

  let attentionValue = '—'
  let attentionHint = 'AI Work Coordinator'
  if (activeCases.isLoading) {
    attentionHint = 'Loading…'
  } else if (activeCases.isError) {
    attentionHint = 'Could not load'
  } else if (activeCases.data) {
    const groups = groupCases(activeCases.data, [])
    const needsCount = groups.needsYou.length
    const waitingCount = groups.waiting.length
    attentionValue = String(needsCount)
    if (needsCount === 0 && waitingCount === 0) {
      attentionHint = 'Nothing needs your attention'
    } else if (waitingCount === 0) {
      attentionHint = needsCount === 1 ? 'Open case you can act on' : 'Open cases you can act on'
    } else {
      attentionHint = waitingCount + ' waiting on others'
    }
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard title="Pending leave" value={leaveValue} hint={leaveHint} icon={CalendarDaysIcon} tone="bg-warning-soft text-warning" />
      <KpiCard title="Clocked in today" value={todayValue} hint={todayHint} icon={Clock3Icon} />
      <KpiCard title="Current employees" value={employeesValue} hint={employeesHint} icon={UsersIcon} />
      <KpiCard title="Needs attention" value={attentionValue} hint={attentionHint} icon={SparklesIcon} />
    </div>
  )
}

// Department Head: team size, the team's attendance today and the team's leave.
export function TeamKpiRow({ data }) {
  const { can } = useSession()
  const team = data.team
  const canLeave = can('leave:view')

  let teamValue = '—'
  let teamHint = 'No department assigned yet'
  if (team) {
    teamValue = String(team.size)
    teamHint = team.department.name
  }

  let clockedValue = '—'
  let clockedHint = 'No department assigned yet'
  if (team) {
    clockedValue = String(team.today.clockedIn)
    clockedHint = team.today.stillWorking + ' still working · ' + team.today.finished + ' finished'
  }

  let onLeaveValue = '—'
  let onLeaveHint = 'No department assigned yet'
  if (team) {
    onLeaveValue = String(team.today.onLeave)
    onLeaveHint = 'Approved leave today'
  }

  let pendingValue = '—'
  let pendingHint
  if (!canLeave) {
    pendingHint = 'Leave is not available'
  } else if (!team) {
    pendingHint = 'No department assigned yet'
  } else {
    const pending = team.pendingLeaveCount
    pendingValue = String(pending)
    if (pending === 0) {
      pendingHint = 'No requests waiting'
    } else if (pending === 1) {
      pendingHint = 'Request waiting for a decision'
    } else {
      pendingHint = 'Requests waiting for a decision'
    }
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard title="My team" value={teamValue} hint={teamHint} icon={UsersIcon} />
      <KpiCard title="Clocked in today" value={clockedValue} hint={clockedHint} icon={Clock3Icon} />
      <KpiCard title="On leave today" value={onLeaveValue} hint={onLeaveHint} icon={CalendarDaysIcon} />
      <KpiCard title="Pending leave" value={pendingValue} hint={pendingHint} icon={CalendarCheckIcon} tone="bg-warning-soft text-warning" />
    </div>
  )
}
