// Main purpose: Shows a short status or error message box.
import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'

// Defines the color styles for each alert tone.
const alertVariants = cva('flex gap-3 rounded-lg border px-4 py-3.5 text-sm shadow-[inset_0_1px_0_rgb(255_255_255/0.2)] dark:shadow-none [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0', {
  variants: {
    variant: {
      info: 'border-info/25 bg-info-soft text-info',
      danger: 'border-danger/25 bg-danger-soft text-danger',
      warning: 'border-warning/25 bg-warning-soft text-warning',
      success: 'border-success/25 bg-success-soft text-success',
      neutral: 'bg-muted text-foreground',
    },
  },
  defaultVariants: { variant: 'info' },
})

// role="alert" makes screen readers announce errors as soon as they appear.
export function Alert({ className, variant, live = false, ...props }) {
  const role = variant === 'danger' || live ? 'alert' : 'status'
  return <div role={role} className={cn(alertVariants({ variant }), className)} {...props} />
}
