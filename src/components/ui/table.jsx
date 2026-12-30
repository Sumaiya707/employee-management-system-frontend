// Main purpose: Provides reusable building blocks for data tables.
import { cn } from '@/lib/utils'

// The wrapper scrolls sideways on small screens instead of cutting content off.
// Table container that wraps the HTML table element.
export function Table({ className, ...props }) {
  return (
    <div data-slot="table-container" className="relative w-full overflow-x-auto">
      <table data-slot="table" className={cn('w-full caption-bottom border-collapse text-sm', className)} {...props} />
    </div>
  )
}

// A solid stone header and glacier row hover keep dense tables readable.
export function TableHeader({ className, ...props }) {
  return <thead data-slot="table-header" className={cn('bg-muted dark:bg-muted/90 [&_tr]:border-b [&_tr]:border-border', className)} {...props} />
}

// Area that holds the main data rows.
export function TableBody({ className, ...props }) {
  return <tbody data-slot="table-body" className={cn('[&_tr:last-child]:border-0', className)} {...props} />
}

// Single horizontal row in a table.
export function TableRow({ className, ...props }) {
  return (
    <tr
      data-slot="table-row"
      className={cn('border-b border-border/75 transition-colors hover:bg-accent-soft/30 dark:border-border dark:hover:bg-muted/55', className)}
      {...props}
    />
  )
}

// Header cell that labels a table column.
export function TableHead({ className, ...props }) {
  return (
    <th
      data-slot="table-head"
      scope="col"
      // Strong, dark uppercase labels give a clear hierarchy over the data below.
      className={cn(
        'h-12 px-3 text-left align-middle text-xs font-bold tracking-[0.06em] whitespace-nowrap text-foreground uppercase sm:px-4',
        className,
      )}
      {...props}
    />
  )
}

// Standard data cell inside a table row.
export function TableCell({ className, ...props }) {
  // Phones: px-3 (12px) side padding, from 640px: px-4 as before.
  return <td data-slot="table-cell" className={cn('px-3 py-3.5 align-middle whitespace-nowrap sm:px-4', className)} {...props} />
}

// Small grey line under a cell's main text, shown only below 1024px.
// It carries the values of columns that are hidden on phones and tablets,
// so no information is lost. Long text wraps onto more lines.
export function TableCellNote({ className, ...props }) {
  return <span data-slot="table-cell-note" className={cn('mt-0.5 block whitespace-normal text-xs text-muted-foreground lg:hidden', className)} {...props} />
}
