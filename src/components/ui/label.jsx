import { Label as LabelPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

export function Label({ className, ...props }) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn('text-small font-medium leading-none text-foreground select-none peer-disabled:opacity-60', className)}
      {...props}
    />
  )
}
