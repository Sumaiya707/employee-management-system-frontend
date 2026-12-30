// Main purpose: Shows a form field label linked to its input.
import { Label as LabelPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

// Text label that connects to a form control for accessibility.
export function Label({ className, ...props }) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn('text-small leading-none font-semibold tracking-[0.01em] text-foreground select-none peer-disabled:opacity-60', className)}
      {...props}
    />
  )
}
