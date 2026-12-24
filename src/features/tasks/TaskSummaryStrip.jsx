// The summary above the task list, in one card with two parts:
//   Overview         how many tasks are open, how much is completed, and one bar
//                    that shows how the tasks are spread over the statuses
//   Needs attention  three tiles (overdue, due soon, to review / returned);
//                    "returned" = Ongoing tasks a manager sent back for changes;
//                    clicking one shows those tasks, clicking it again goes back
//
//   summary   the numbers from GET /api/tasks/summary (null while loading)
//   isMine    true on "My Tasks"
//   filters   { status, deadline } now in use (to mark the active tile)
//   onPick    onPick(status, deadline) sets both filters
import { AlarmClockIcon, CalendarXIcon, RotateCcwIcon, SendIcon } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

// The colours of a tile that has tasks: the icon box and the number.
const TONES = {
  danger: { box: 'bg-danger-soft text-danger', value: 'text-danger' },
  warning: { box: 'bg-warning-soft text-warning', value: 'text-warning' },
  accent: { box: 'bg-accent-soft text-accent-soft-foreground', value: 'text-foreground' },
}

// One part of the status bar, with its colour (existing theme colours only).
function buildSegments(summary, isMine) {
  return [
    { key: 'completed', label: 'Completed', value: summary.completed, color: 'bg-success' },
    { key: 'in_review', label: isMine ? 'In review' : 'To review', value: summary.in_review, color: 'bg-chart-3 dark:bg-warning' },
    { key: 'ongoing', label: 'Ongoing', value: summary.ongoing, color: 'bg-chart-2 dark:bg-accent' },
    { key: 'pending', label: 'Pending', value: summary.pending, color: 'bg-accent/45' },
    { key: 'assigned', label: 'Assigned', value: summary.assigned, color: 'bg-muted-foreground/40' },
  ]
}

function SectionLabel({ children }) {
  return <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{children}</p>
}

function AttentionTile({ icon: Icon, label, value, tone, isActive, onClick }) {
  const hasTasks = value > 0
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isActive}
      className={cn(
        'flex min-w-0 flex-col gap-2 rounded-lg border bg-card p-3 text-left transition-colors hover:border-ring/50 hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        isActive && 'border-ring ring-1 ring-ring/40',
      )}
    >
      <span className={cn('flex size-7 items-center justify-center rounded-md', hasTasks ? TONES[tone].box : 'bg-muted text-muted-foreground')}>
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <span>
        <span className={cn('block text-xl leading-none font-semibold tabular-nums', hasTasks ? TONES[tone].value : 'text-foreground')}>{value}</span>
        <span className="mt-1 block truncate text-xs text-muted-foreground">{label}</span>
      </span>
    </button>
  )
}

export function TaskSummaryStrip({ summary, isMine, filters, onPick }) {
  if (!summary) {
    return <Skeleton className="mb-6 h-[180px] rounded-lg lg:h-[132px]" />
  }

  const open = summary.assigned + summary.pending + summary.ongoing + summary.in_review
  // Completed out of all tasks that were not cancelled.
  const counted = summary.total - summary.cancelled
  const completedPercent = counted > 0 ? Math.round((summary.completed / counted) * 100) : 0
  const segments = buildSegments(summary, isMine)

  // The third tile: managers review work in review; employees fix returned work.
  const tiles = [
    { key: 'overdue', icon: CalendarXIcon, label: 'Overdue', value: summary.overdue, tone: 'danger', deadline: 'overdue' },
    { key: 'due_soon', icon: AlarmClockIcon, label: 'Due soon', value: summary.dueSoon, tone: 'warning', deadline: 'due_soon' },
  ]
  if (isMine) {
    tiles.push({ key: 'returned', icon: RotateCcwIcon, label: 'Returned', value: summary.returned, tone: 'danger', status: 'returned' })
  } else {
    tiles.push({ key: 'in_review', icon: SendIcon, label: 'To review', value: summary.in_review, tone: 'accent', status: 'in_review' })
  }

  function handlePick(tile, isActive) {
    // A second click on the active tile goes back to the open tasks.
    if (isActive) {
      onPick('open', '')
    } else if (tile.deadline) {
      onPick('open', tile.deadline)
    } else {
      onPick(tile.status, '')
    }
  }

  return (
    <Card className="mb-6 grid overflow-hidden lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)]">
      {/* Overview */}
      <section aria-label="Overview" className="p-5">
        <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
          <div>
            <SectionLabel>Open tasks</SectionLabel>
            <p className="mt-1.5 flex items-baseline gap-2">
              <span className="text-4xl leading-none font-semibold tracking-tight tabular-nums">{open}</span>
              <span className="text-sm text-muted-foreground">of {summary.total} in total</span>
            </p>
          </div>
          <div>
            <SectionLabel>Completion</SectionLabel>
            <p className="mt-1.5 flex items-baseline gap-2">
              <span className="text-4xl leading-none font-semibold tracking-tight tabular-nums">{completedPercent}%</span>
              <span className="text-sm text-muted-foreground">
                {summary.completed} of {counted} done
              </span>
            </p>
          </div>
        </div>

        {/* How the tasks are spread over the statuses (cancelled tasks are left out). */}
        <div className="mt-5 flex h-2 overflow-hidden rounded-full bg-muted" role="img" aria-label={segments.map((part) => part.value + ' ' + part.label.toLowerCase()).join(', ')}>
          {counted > 0
            ? segments.map((part) => (part.value > 0 ? <span key={part.key} className={cn('h-full border-r-2 border-card last:border-r-0', part.color)} style={{ width: (part.value / counted) * 100 + '%' }} /> : null))
            : null}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          {segments.map((part) => (
            <li key={part.key} className="inline-flex items-center gap-1.5">
              <span className={cn('size-2 rounded-full', part.color)} aria-hidden="true" />
              {part.label}
              <span className="font-medium text-foreground tabular-nums">{part.value}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Needs attention */}
      <section aria-label="Needs attention" className="border-t bg-muted/30 p-5 lg:border-t-0 lg:border-l">
        <SectionLabel>Needs attention</SectionLabel>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {tiles.map((tile) => {
            const isActive = tile.deadline ? filters.deadline === tile.deadline : filters.status === tile.status && !filters.deadline
            return (
              <AttentionTile
                key={tile.key}
                icon={tile.icon}
                label={tile.label}
                value={tile.value}
                tone={tile.tone}
                isActive={isActive}
                onClick={() => handlePick(tile, isActive)}
              />
            )
          })}
        </div>
      </section>
    </Card>
  )
}
