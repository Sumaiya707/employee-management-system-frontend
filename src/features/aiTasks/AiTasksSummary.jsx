// The slim metrics bar under the AI Tasks title: pending reviews, attendance
// follow-ups and incomplete employee profiles. Each number links to its section.
// It reuses the page's own requests (RTK Query shares them), so it adds no extra
// calls, and it shows only the numbers this user may see:
//   canReview    pending correction requests (HR, Super Admin)
//   canFollowUp  follow-up topics (HR: everyone, Department Head: their team)
import { CalendarClockIcon, ClipboardCheckIcon, UserRoundPenIcon } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { useGetFollowUpsQuery, useGetPendingCorrectionsQuery } from './aiTasksApi'

// How many people a follow-up topic lists, or null when the user does not get that topic.
function peopleIn(followUps, topic) {
  if (!followUps) {
    return null
  }
  const found = followUps.topics.find((item) => item.topic === topic)
  return found ? found.people.length : null
}

function Metric({ href, icon: Icon, label, value, hint }) {
  const isLoading = value === undefined
  const needsAction = value > 0
  return (
    <a
      href={href}
      className="group flex min-w-0 flex-1 items-center gap-3 px-4 py-3.5 transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset sm:px-5"
    >
      <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-md', needsAction ? 'bg-accent-soft text-accent-soft-foreground' : 'bg-muted text-muted-foreground')}>
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block text-2xl leading-none font-semibold text-foreground tabular-nums">{isLoading ? '–' : value}</span>
        <span className="mt-1 block truncate text-xs text-muted-foreground">
          {label}
          {hint ? <span className="hidden sm:inline"> · {hint}</span> : null}
        </span>
      </span>
    </a>
  )
}

export function AiTasksSummary({ canReview, canFollowUp }) {
  const pending = useGetPendingCorrectionsQuery(undefined, { skip: !canReview })
  const followUps = useGetFollowUpsQuery(undefined, { skip: !canFollowUp })

  const metrics = []
  if (canReview) {
    metrics.push({
      key: 'reviews',
      href: '#pending-decisions',
      icon: ClipboardCheckIcon,
      label: 'Pending reviews',
      value: pending.data ? pending.data.length : undefined,
    })
  }
  if (canFollowUp) {
    const data = followUps.data
    const missingOut = peopleIn(data, 'missing_clock_out')
    const noAttendance = peopleIn(data, 'no_attendance')
    let attendance
    if (data) {
      attendance = (missingOut || 0) + (noAttendance || 0)
    }
    metrics.push({ key: 'attendance', href: '#follow-ups', icon: CalendarClockIcon, label: 'Attendance follow-ups', value: attendance, hint: 'employees' })
    // Only when the backend gives this user the "missing details" topic.
    const profiles = peopleIn(data, 'missing_details')
    if (!data || profiles !== null) {
      metrics.push({ key: 'profiles', href: '#follow-ups', icon: UserRoundPenIcon, label: 'Incomplete profiles', value: data ? profiles : undefined })
    }
  }

  if (metrics.length === 0) {
    return null
  }

  return (
    <Card className="mb-8 flex flex-col divide-y overflow-hidden sm:flex-row sm:divide-x sm:divide-y-0">
      {metrics.map((metric) => (
        <Metric key={metric.key} href={metric.href} icon={metric.icon} label={metric.label} value={metric.value} hint={metric.hint} />
      ))}
    </Card>
  )
}
