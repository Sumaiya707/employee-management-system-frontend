// Main purpose: Shows a placeholder shape while content is loading.
import { cn } from '@/lib/utils'

// Animated placeholder block that reserves space during loading.
export function Skeleton({ className, ...props }) {
  return <div aria-hidden="true" className={cn('skeleton rounded-lg', className)} {...props} />
}
