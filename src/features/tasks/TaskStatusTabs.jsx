// The status tabs at the top of the task list: Open, All, and one tab per status,
// each with its number of tasks. The active tab is underlined in the accent colour.
// On small screens the row scrolls sideways (the page itself never does).
//   value     the status filter now in use ('open', 'all' or a status)
//   summary   the numbers from GET /api/tasks/summary (null while loading)
//   isMine    true on "My Tasks" (then "Submitted" instead of "To Review")
//   onChange  called with the new status
import { cn } from '@/lib/utils'

// The tabs in the order of the work: new → working → review → done.
function buildTabs(summary, isMine) {
  let open = null
  if (summary) {
    open = summary.assigned + summary.in_progress + summary.submitted + summary.returned
  }
  const count = (key) => (summary ? summary[key] : null)
  return [
    { value: 'open', label: 'Open', count: open },
    { value: 'all', label: 'All', count: count('total') },
    { value: 'assigned', label: 'Assigned', count: count('assigned') },
    { value: 'in_progress', label: 'In Progress', count: count('in_progress') },
    { value: 'submitted', label: isMine ? 'Submitted' : 'To Review', count: count('submitted') },
    { value: 'returned', label: 'Returned', count: count('returned') },
    { value: 'completed', label: 'Completed', count: count('completed') },
    { value: 'cancelled', label: 'Cancelled', count: count('cancelled') },
  ]
}

export function TaskStatusTabs({ value, summary, isMine, onChange }) {
  const tabs = buildTabs(summary, isMine)
  return (
    <div className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:none]">
      <div role="group" aria-label="Task status" className="flex min-w-max px-2">
        {tabs.map((tab) => {
          const isActive = tab.value === value
          return (
            <button
              key={tab.value}
              type="button"
              aria-pressed={isActive}
              onClick={() => onChange(tab.value)}
              className={cn(
                'relative inline-flex h-12 items-center gap-2 px-3 text-[13px] whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset',
                // The underline of the active tab.
                'after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full',
                isActive ? 'font-semibold text-foreground after:bg-accent' : 'font-medium text-muted-foreground after:bg-transparent hover:text-foreground',
              )}
            >
              {tab.label}
              {tab.count !== null ? (
                <span
                  className={cn(
                    'min-w-5 rounded-md px-1.5 py-0.5 text-center text-[11px] leading-none font-semibold tabular-nums',
                    isActive ? 'bg-accent-soft text-accent-soft-foreground' : 'bg-muted text-muted-foreground',
                  )}
                >
                  {tab.count}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}
