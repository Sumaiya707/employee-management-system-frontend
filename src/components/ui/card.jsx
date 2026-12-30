// Main purpose: Groups related content in a bordered card container.
import { cn } from '@/lib/utils'

// Warm ivory cards lift gently off the stone canvas with a fine border and
// soft shadow. Dark mode swaps to an inset hairline and deeper separation.
// Outer box that holds the card content.
export function Card({ className, ...props }) {
  return (
    <div
      data-slot="card"
      className={cn('rounded-xl border border-border/90 bg-card text-card-foreground shadow-[var(--shadow-card)]', className)}
      {...props}
    />
  )
}

// Top row of a card, usually holding the title and actions.
export function CardHeader({ className, ...props }) {
  return <div data-slot="card-header" className={cn('flex flex-wrap items-start justify-between gap-3 px-5 pt-5', className)} {...props} />
}

// Main heading inside a card. Uses h2 by default but can be changed with "as".
export function CardTitle({ className, as: Heading = 'h2', ...props }) {
  return <Heading data-slot="card-title" className={cn('font-display text-[17px] leading-snug font-semibold tracking-[-0.015em]', className)} {...props} />
}

// Short helper text shown under the card title.
export function CardDescription({ className, ...props }) {
  return <p data-slot="card-description" className={cn('mt-1.5 text-small leading-relaxed text-muted-foreground', className)} {...props} />
}

// Main body area with padding for the card content.
export function CardContent({ className, ...props }) {
  return <div data-slot="card-content" className={cn('px-5 py-5', className)} {...props} />
}

// Bottom row of a card, often holding buttons or extra actions.
export function CardFooter({ className, ...props }) {
  return <div data-slot="card-footer" className={cn('flex items-center gap-2 border-t border-border/80 bg-muted/20 px-5 py-3', className)} {...props} />
}
