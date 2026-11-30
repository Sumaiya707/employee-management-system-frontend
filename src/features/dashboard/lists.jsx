// Dashboard list: recent activity (Super Admin: everyone's; HR: their own).
import { EmptyState } from '@/components/QueryState'
import { activityLabel, formatDateTime, fullName } from '@/lib/format'

export function ActivityList({ items, showActor = true, emptyText = 'No activity recorded yet.' }) {
  if (!items || items.length === 0) {
    return <EmptyState title="No activity" text={emptyText} className="py-8" />
  }
  return (
    <ol className="-my-2 divide-y">
      {items.map((item) => (
        <li key={item.id} className="flex items-start justify-between gap-4 py-2.5">
          <div className="min-w-0">
            <p className="text-sm">{item.description || activityLabel(item.action)}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {showActor ? (item.actor ? fullName(item.actor) : 'System') + ' · ' : ''}
              {activityLabel(item.action)}
            </p>
          </div>
          <time dateTime={item.createdAt} className="shrink-0 text-xs text-muted-foreground">
            {formatDateTime(item.createdAt)}
          </time>
        </li>
      ))}
    </ol>
  )
}
