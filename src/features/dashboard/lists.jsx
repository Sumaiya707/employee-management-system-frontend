// Main purpose: Shows recent activity as a simple vertical timeline.
// Dashboard list: recent activity (Super Admin: everyone's; HR: their own),
// shown as a timeline: a petrol dot for each entry, joined by a thin line.
import { EmptyState } from '@/components/QueryState'
import { activityLabel, formatDateTime, fullName } from '@/lib/format'

// Renders recent activity as a timeline or shows an empty message.
export function ActivityList({ items, showActor = true, emptyText = 'No activity recorded yet.' }) {
  if (!items || items.length === 0) {
    return <EmptyState title="No activity" text={emptyText} className="py-8" />
  }
  return (
    <ol>
      {items.map((item, index) => {
        const isLast = index === items.length - 1
        return (
          <li key={item.id} className="flex gap-3">
            {/* The dot, and the line down to the next entry (not after the last one). */}
            <div className="flex flex-col items-center" aria-hidden="true">
              <span className="mt-1.5 size-2 shrink-0 rounded-full bg-accent" />
              {isLast ? null : <span className="mt-1 w-px flex-1 bg-border" />}
            </div>
            <div className={isLast ? 'min-w-0 flex-1' : 'min-w-0 flex-1 pb-4'}>
              <p className="text-sm">{item.description || activityLabel(item.action)}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {/* Show the actor name only when requested, then the action and time. */}
                {showActor ? <span className="font-medium text-foreground">{item.actor ? fullName(item.actor) : 'System'}</span> : null}
                {showActor ? ' · ' : ''}
                {activityLabel(item.action)}
                {' · '}
                <time dateTime={item.createdAt}>{formatDateTime(item.createdAt)}</time>
              </p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
