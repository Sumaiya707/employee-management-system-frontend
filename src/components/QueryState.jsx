// Main purpose: Show loading, empty, and error states for data requests.
import { CircleAlertIcon, InboxIcon, LockIcon, RefreshCwIcon, SearchXIcon, WifiOffIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { normalizeError } from '@/lib/apiError'
import { cn } from '@/lib/utils'

// Placeholder rows for a table or list while it loads.
export function LoadingRows({ rows = 5, className }) {
  return (
    <div className={cn('space-y-3 p-5', className)} role="status" aria-live="polite">
      <span className="sr-only">Loading…</span>
      {Array.from({ length: rows }).map((_, index) => (
        <Skeleton key={index} className="h-9 w-full" />
      ))}
    </div>
  )
}

// Placeholder for a grid of cards (e.g. the employee cards).
export function LoadingCards({ cards = 8, className }) {
  return (
    <div className={cn('grid grid-cols-1 gap-4 bg-muted/50 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3 2xl:grid-cols-4', className)} role="status" aria-live="polite">
      <span className="sr-only">Loading…</span>
      {Array.from({ length: cards }).map((_, index) => (
        <Skeleton key={index} className="h-44" />
      ))}
    </div>
  )
}

// Placeholder cards and a larger panel for dashboard-style content.
export function LoadingBlock({ className }) {
  return (
    <div className={cn('grid gap-4', className)} role="status" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-64" />
    </div>
  )
}

// Shared layout for empty and error messages with an optional action.
function StateBox({ icon: Icon, title, text, action, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-12 text-center', className)}>
      <div className="mb-4 flex size-12 items-center justify-center rounded-2xl border border-border/80 bg-card text-accent shadow-[var(--shadow-card)]">
        <Icon className="size-5" aria-hidden="true" />
      </div>
      <p className="font-display text-lg font-semibold tracking-[-0.015em] text-foreground">{title}</p>
      {text ? <p className="mt-1.5 max-w-sm text-small leading-relaxed text-muted-foreground">{text}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}

// Empty list message; filtered mode uses a search icon.
export function EmptyState({ title = 'Nothing here yet', text, action, filtered = false, className }) {
  return <StateBox icon={filtered ? SearchXIcon : InboxIcon} title={title} text={text} action={action} className={className} />
}

// Shows a failed request in plain words, with "Try again" where it helps.
export function ErrorState({ error, onRetry, className }) {
  const problem = normalizeError(error)
  let icon = CircleAlertIcon
  let title = 'This could not be loaded'
  // Choose an icon and title based on the kind of failure.
  if (problem.status === 'network' || problem.status === 502 || problem.status === 504) {
    icon = WifiOffIcon
    title = 'The server could not be reached'
  } else if (problem.status === 403) {
    icon = LockIcon
    title = 'You do not have access to this'
  } else if (problem.status === 404) {
    icon = SearchXIcon
    title = 'Not found'
  }
  // Retrying only makes sense for temporary failures.
  const canRetry = onRetry && problem.status !== 403 && problem.status !== 404
  return (
    <div role="alert">
      <StateBox
        icon={icon}
        title={title}
        text={problem.message}
        className={className}
        action={
          canRetry ? (
            <Button variant="outline" size="sm" onClick={onRetry}>
              <RefreshCwIcon aria-hidden="true" />
              Try again
            </Button>
          ) : null
        }
      />
    </div>
  )
}
