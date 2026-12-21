// One task in the list: a clickable row with the most important facts.
//   Wide screens (1280px+)  a table row: Task · Assigned to · Status · Priority · Progress · Due
//   Smaller screens         the same facts stacked: title and status, the person,
//                           then priority, due date and progress
// Overdue tasks have a red edge on the left and a red due date.
//   showEmployee  true in the manager's list (who the task is for);
//                 false on "My Tasks" (who gave the task instead)
import { CalendarXIcon, ChevronRightIcon, FlagIcon, MessageSquareIcon } from 'lucide-react'
import { UserAvatar } from '@/components/UserAvatar'
import { formatDate, fullName } from '@/lib/format'
import { cn } from '@/lib/utils'
import { TASK_PRIORITY_LABELS } from './taskLabels'
import { TaskStatusBadge } from './TaskBadges'

// The column widths, shared by the header (TaskListHeader) and every row.
const COLUMNS = 'xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1.2fr)_8rem_5.5rem_8rem_7.5rem_4rem]'

// The colour of the priority flag.
const PRIORITY_TONES = {
  low: 'text-muted-foreground',
  medium: 'text-accent',
  high: 'text-warning',
  urgent: 'text-danger',
}

// Today in the company's time zone, "YYYY-MM-DD" (due dates are company days).
function todayText() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date())
}

// Whole days from today to the due date (negative = in the past).
function daysUntil(dateText) {
  const ms = Date.parse(dateText + 'T00:00:00Z') - Date.parse(todayText() + 'T00:00:00Z')
  return Math.round(ms / (24 * 60 * 60 * 1000))
}

// The column titles above the rows (wide screens only).
export function TaskListHeader({ showEmployee }) {
  return (
    <div
      className={cn(
        'hidden gap-4 border-b bg-muted py-3 pr-4 pl-[21px] text-xs font-bold tracking-[0.06em] text-foreground uppercase xl:grid',
        COLUMNS,
      )}
    >
      <span>Task</span>
      <span>{showEmployee ? 'Assigned to' : 'Assigned by'}</span>
      <span>Status</span>
      <span>Priority</span>
      <span>Progress</span>
      <span>Due</span>
      <span className="text-right">Action</span>
    </div>
  )
}

// The person: the employee (with photo or initials and department), or who gave the task.
function Person({ task, showEmployee, stacked }) {
  if (!showEmployee) {
    return (
      <span className="block truncate text-[13px] text-muted-foreground">
        {stacked ? 'From ' : ''}
        <span className="text-foreground/80">{task.createdBy ? task.createdBy.name : '—'}</span>
      </span>
    )
  }
  const employee = task.assignedTo
  const department = employee.department ? employee.department.name : 'No department'
  if (stacked) {
    return (
      <span className="flex min-w-0 items-center gap-2 text-[13px] text-muted-foreground">
        <UserAvatar person={employee} className="size-6 text-[10px]" />
        <span className="truncate">
          <span className="font-medium text-foreground/85">{fullName(employee)}</span> · {department}
        </span>
      </span>
    )
  }
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <UserAvatar person={employee} className="size-8 text-[11px]" />
      <span className="min-w-0">
        <span className="block truncate text-[13px] font-medium text-foreground">{fullName(employee)}</span>
        <span className="block truncate text-xs text-muted-foreground">{department}</span>
      </span>
    </span>
  )
}

function Priority({ priority }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-foreground/85">
      <FlagIcon className={cn('size-3.5', PRIORITY_TONES[priority])} aria-hidden="true" />
      {TASK_PRIORITY_LABELS[priority] || priority}
    </span>
  )
}

// A progress bar with its percentage: green when done, grey when not started.
function Progress({ task }) {
  let color = 'bg-accent'
  if (task.progress === 100 || task.status === 'completed') {
    color = 'bg-success'
  } else if (task.status === 'cancelled') {
    color = 'bg-muted-foreground/40'
  }
  return (
    <span className="flex items-center gap-2.5">
      <span className="h-2 min-w-16 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Progress" aria-valuenow={task.progress} aria-valuemin={0} aria-valuemax={100}>
        <span className={cn('block h-full rounded-full', color)} style={{ width: task.progress + '%' }} />
      </span>
      <span className="w-9 text-right text-xs font-semibold text-foreground/80 tabular-nums">{task.progress}%</span>
    </span>
  )
}

// The due date with a short hint: "3 days overdue", "Due today", "In 5 days".
function DueDate({ task, stacked }) {
  const days = daysUntil(task.dueDate)
  let hint = ''
  let tone = 'text-muted-foreground'
  if (task.isOverdue) {
    hint = -days === 1 ? '1 day overdue' : -days + ' days overdue'
    tone = 'text-danger'
  } else if (task.isDueSoon) {
    hint = days === 0 ? 'Due today' : 'Due tomorrow'
    tone = 'text-warning'
  } else if (!task.isLocked && task.status !== 'submitted' && days > 1) {
    hint = 'In ' + days + ' days'
  }

  if (stacked) {
    return (
      <span className={cn('inline-flex items-center gap-1.5 text-[13px]', task.isOverdue || task.isDueSoon ? cn('font-medium', tone) : 'text-muted-foreground')}>
        {task.isOverdue ? <CalendarXIcon className="size-3.5" aria-hidden="true" /> : null}
        Due {formatDate(task.dueDate)}
        {hint && (task.isOverdue || task.isDueSoon) ? ' · ' + hint : ''}
      </span>
    )
  }
  return (
    <span className="block">
      <span className={cn('block text-[13px] font-medium', task.isOverdue ? 'text-danger' : 'text-foreground/85')}>{formatDate(task.dueDate)}</span>
      {hint ? <span className={cn('block text-xs', tone, (task.isOverdue || task.isDueSoon) && 'font-medium')}>{hint}</span> : null}
    </span>
  )
}

function CommentCount({ count }) {
  if (count === 0) {
    return null
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground" title="Comments and updates">
      <MessageSquareIcon className="size-3.5" aria-hidden="true" />
      <span className="sr-only">Comments:</span>
      {count}
    </span>
  )
}

export function TaskCard({ task, showEmployee, onOpen }) {
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          'group block w-full border-l-[3px] py-3.5 pr-4 pl-[18px] text-left transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset',
          task.isOverdue ? 'border-l-danger' : 'border-l-transparent',
        )}
      >
        {/* Smaller screens: stacked */}
        <span className="flex flex-col gap-2.5 xl:hidden">
          <span className="flex items-start justify-between gap-3">
            <span className="min-w-0">
              <span className="line-clamp-2 text-[15px] leading-snug font-semibold text-foreground">{task.title}</span>
            </span>
            <span className="shrink-0">
              <TaskStatusBadge status={task.status} />
            </span>
          </span>
          <Person task={task} showEmployee={showEmployee} stacked />
          <span className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
            <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <Priority priority={task.priority} />
              <DueDate task={task} stacked />
              <CommentCount count={task.commentCount} />
            </span>
            <span className="sm:w-56">
              <Progress task={task} />
            </span>
          </span>
        </span>

        {/* Wide screens: one table row */}
        <span className={cn('hidden items-center gap-4 xl:grid', COLUMNS)}>
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate text-[15px] font-semibold text-foreground" title={task.title}>
              {task.title}
            </span>
            <CommentCount count={task.commentCount} />
          </span>
          <Person task={task} showEmployee={showEmployee} />
          <span>
            <TaskStatusBadge status={task.status} />
          </span>
          <Priority priority={task.priority} />
          <Progress task={task} />
          <DueDate task={task} />
          <ChevronRightIcon className="size-4 justify-self-end text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden="true" />
        </span>
      </button>
    </li>
  )
}

// One task in the card view: a tile in a grid with the same facts as a row,
// plus the start of the description.
//   Top     status and priority
//   Middle  title, description (two lines), the person
//   Bottom  progress, due date and comments
// Overdue tasks have a red edge on top and a red due date.
export function TaskGridCard({ task, showEmployee, onOpen }) {
  return (
    <li className="min-w-0">
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          'group flex h-full w-full flex-col gap-3 rounded-xl border border-t-[3px] border-border/90 bg-card p-4 text-left shadow-[var(--shadow-card)] transition-[border-color,box-shadow] hover:border-foreground/25 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
          task.isOverdue ? 'border-t-danger' : 'border-t-border',
        )}
      >
        <span className="flex items-center justify-between gap-3">
          <TaskStatusBadge status={task.status} />
          <Priority priority={task.priority} />
        </span>

        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="line-clamp-2 text-[15px] leading-snug font-semibold text-foreground" title={task.title}>
            {task.title}
          </span>
          {task.description ? <span className="line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">{task.description}</span> : null}
        </span>

        <Person task={task} showEmployee={showEmployee} stacked />

        <span className="flex flex-col gap-2.5 border-t pt-3">
          <Progress task={task} />
          <span className="flex items-center justify-between gap-3">
            <DueDate task={task} stacked />
            <CommentCount count={task.commentCount} />
          </span>
        </span>
      </button>
    </li>
  )
}
