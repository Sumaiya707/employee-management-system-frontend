// Main purpose: Displays a small label for status or categories.
import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'

// Defines the color styles for each badge tone.
const badgeVariants = cva(
  'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] leading-5 font-semibold tracking-[0.01em] whitespace-nowrap ring-1 ring-inset',
  {
    variants: {
      variant: {
        neutral: 'bg-muted/80 text-muted-foreground ring-border/80',
        accent: 'bg-accent-soft text-accent-soft-foreground ring-accent/20',
        success: 'bg-success-soft text-success ring-success/20',
        warning: 'bg-warning-soft text-warning ring-warning/25',
        danger: 'bg-danger-soft text-danger ring-danger/20',
        outline: 'bg-transparent text-muted-foreground ring-border',
      },
    },
    defaultVariants: { variant: 'neutral' },
  },
)

// dot: shows a small status dot before the text.
export function Badge({ className, variant, dot = false, children, ...props }) {
  return (
    <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props}>
      {dot ? <span aria-hidden="true" className="size-1.5 rounded-full bg-current" /> : null}
      {children}
    </span>
  )
}
