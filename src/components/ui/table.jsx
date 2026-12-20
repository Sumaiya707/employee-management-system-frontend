import { cn } from '@/lib/utils'

// The wrapper scrolls sideways on small screens instead of cutting content off.
export function Table({ className, ...props }) {
  return (
    <div data-slot="table-container" className="relative w-full overflow-x-auto">
      <table data-slot="table" className={cn('w-full caption-bottom border-collapse text-sm', className)} {...props} />
    </div>
  )
}

// Dark mode: the header and the row hover use stronger fills, because the
// light-mode half-transparent grey almost disappears on a dark card.
export function TableHeader({ className, ...props }) {
  return <thead data-slot="table-header" className={cn('bg-muted/50 dark:bg-muted [&_tr]:border-b', className)} {...props} />
}

export function TableBody({ className, ...props }) {
  return <tbody data-slot="table-body" className={cn('[&_tr:last-child]:border-0', className)} {...props} />
}

export function TableRow({ className, ...props }) {
  return <tr data-slot="table-row" className={cn('border-b transition-colors hover:bg-muted/40 dark:hover:bg-muted/60', className)} {...props} />
}

export function TableHead({ className, ...props }) {
  return (
    <th
      data-slot="table-head"
      scope="col"
      // Header labels: small, semibold, with a little letter-spacing. Light mode uses a
      // slightly darker grey than muted text, so the labels are easy to read on the
      // header background; dark mode keeps the muted colour on its stronger header.
      className={cn(
        'h-10 whitespace-nowrap px-3 text-left sm:px-4 align-middle text-xs font-semibold tracking-wide text-foreground/70 dark:text-muted-foreground',
        className,
      )}
      {...props}
    />
  )
}

export function TableCell({ className, ...props }) {
  // Phones: px-3 (12px) side padding, from 640px: px-4 as before.
  return <td data-slot="table-cell" className={cn('whitespace-nowrap px-3 py-3 align-middle sm:px-4', className)} {...props} />
}

// Small grey line under a cell's main text, shown only below 1024px.
// It carries the values of columns that are hidden on phones and tablets,
// so no information is lost. Long text wraps onto more lines.
export function TableCellNote({ className, ...props }) {
  return <span data-slot="table-cell-note" className={cn('mt-0.5 block whitespace-normal text-xs text-muted-foreground lg:hidden', className)} {...props} />
}
