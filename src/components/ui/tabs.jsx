// Main purpose: Shows a row of tab buttons to switch between views.
import { cn } from '@/lib/utils'

// One row of tab buttons, used on every page that switches views.
// options: [{ value, label }], value: the active option, onChange(value).
// Highlights the selected tab and calls onChange when another tab is clicked.
export function SegmentedTabs({ options, value, onChange, label, size = 'default', className }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn('inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-border/70 bg-muted/70 p-1 shadow-[inset_0_1px_2px_rgb(5_5_5/0.05)] dark:bg-muted/60 dark:shadow-[inset_0_1px_2px_rgb(0_0_0/0.2)]', className)}
    >
      {options.map((option) => {
        const isActive = option.value === value
        return (
          <button
            key={option.value || 'all'}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(option.value)}
            className={cn(
              'shrink-0 rounded-lg px-3 font-semibold whitespace-nowrap transition-[color,background-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
              size === 'sm' ? 'h-7 text-small' : 'h-8 text-sm',
              // The selected tab: a raised white card with deep forest-green ink.
              // Dark mode: a soft mint tint against the deeper tab rail.
              isActive
                ? 'bg-card text-primary shadow-[0_1px_2px_rgb(5_5_5/0.1)] dark:bg-accent-soft dark:text-accent dark:shadow-none'
                : 'text-muted-foreground hover:bg-card/65 hover:text-foreground',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
