// Main purpose: Show the app brand mark with its monogram, name, and optional description.
import { BRAND } from '@/config/brand'
import { cn } from '@/lib/utils'

// Text-based brand: a warm monogram and deep teal wordmark.
export function BrandMark({ className, inverted = false, showDescription = false }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      {/* Use inverted colours for dark sidebars and show the description only when asked. */}
      <span
        aria-hidden="true"
        className={cn(
          'relative flex size-8.5 items-center justify-center rounded-[10px] font-display text-[16px] font-bold shadow-[0_1px_2px_rgb(4_25_28/0.18),inset_0_1px_0_rgb(255_255_255/0.14)]',
          inverted
            ? 'bg-[var(--brand-inverted-bg)] text-[var(--brand-inverted-fg)]'
            : 'bg-primary text-primary-foreground',
        )}
      >
        P
        <span className="absolute right-1.5 bottom-1.5 size-1.5 rounded-[2px] bg-highlight" />
      </span>
      <span className="flex flex-col leading-tight">
        <span className={cn('font-display text-[18px] leading-none font-semibold tracking-[-0.035em]', inverted ? 'text-sidebar-foreground' : 'text-foreground')}>
          {BRAND.name}
        </span>
        {showDescription ? (
          <span className={cn('mt-1 text-[10px] tracking-[0.04em]', inverted ? 'text-sidebar-muted' : 'text-muted-foreground')}>{BRAND.description}</span>
        ) : null}
      </span>
    </div>
  )
}
