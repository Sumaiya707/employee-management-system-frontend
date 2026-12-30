// Main purpose: Show page controls and the visible row range for paginated lists.
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'

// Uses the backend's meta: { page, limit, total, totalPages }.
export function Pagination({ meta, onPageChange, isFetching = false }) {
  // Hide the pagination when there are no rows.
  if (!meta || meta.total === 0) {
    return null
  }
  // Work out which row numbers are visible on the current page.
  const first = (meta.page - 1) * meta.limit + 1
  const last = Math.min(meta.page * meta.limit, meta.total)
  return (
    <nav aria-label="Pagination" className="flex flex-col gap-3 border-t border-border/80 px-4 py-3 text-[13px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      {/* Announce the visible row range when the page changes. */}
      <p aria-live="polite">
        Showing <span className="font-medium text-foreground">{first}</span>–<span className="font-medium text-foreground">{last}</span> of{' '}
        <span className="font-medium text-foreground">{meta.total}</span>
      </p>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => onPageChange(meta.page - 1)} disabled={meta.page <= 1 || isFetching}>
          <ChevronLeftIcon aria-hidden="true" />
          Previous
        </Button>
        <span className="px-1 tabular-nums">
          Page {meta.page} of {Math.max(meta.totalPages, 1)}
        </span>
        <Button variant="outline" size="sm" onClick={() => onPageChange(meta.page + 1)} disabled={meta.page >= meta.totalPages || isFetching}>
          Next
          <ChevronRightIcon aria-hidden="true" />
        </Button>
      </div>
    </nav>
  )
}
