import { cn } from '@/lib/utils'

// One row of tab buttons, used on every page that switches views.
// options: [{ value, label }], value: the active option, onChange(value).
export function SegmentedTabs({ options, value, onChange, label, size = 'default', className }) {
  return (
    <div role="group" aria-label={label} className={cn('inline-flex max-w-full flex-wrap gap-1 rounded-md bg-muted p-1', className)}>
      {options.map((option) => {
        const isActive = option.value === value
        return (
          <button
            key={option.value || 'all'}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(option.value)}
            className={cn(
              'shrink-0 whitespace-nowrap rounded-sm px-3 font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
              size === 'sm' ? 'h-7 text-[13px]' : 'h-8 text-sm',
              // Dark mode: the selected tab is a soft petrol tint (a card colour would look sunken there).
              isActive ? 'bg-card text-foreground shadow-sm dark:bg-accent-soft dark:text-accent-soft-foreground dark:shadow-none' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
