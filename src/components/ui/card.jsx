import { cn } from '@/lib/utils'

// Deep Pine: a very faint inner top highlight separates the card from the
// page without relying on a heavy shadow.
export function Card({ className, ...props }) {
  return (
    <div
      data-slot="card"
      className={cn('rounded-lg border bg-card text-card-foreground dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.035)]', className)}
      {...props}
    />
  )
}

export function CardHeader({ className, ...props }) {
  return <div data-slot="card-header" className={cn('flex flex-wrap items-start justify-between gap-3 px-5 pt-5', className)} {...props} />
}

export function CardTitle({ className, as: Heading = 'h2', ...props }) {
  return <Heading data-slot="card-title" className={cn('text-base font-semibold leading-snug', className)} {...props} />
}

export function CardDescription({ className, ...props }) {
  return <p data-slot="card-description" className={cn('mt-1 text-small text-muted-foreground', className)} {...props} />
}

export function CardContent({ className, ...props }) {
  return <div data-slot="card-content" className={cn('px-5 py-5', className)} {...props} />
}

export function CardFooter({ className, ...props }) {
  return <div data-slot="card-footer" className={cn('flex items-center gap-2 border-t px-5 py-3', className)} {...props} />
}
