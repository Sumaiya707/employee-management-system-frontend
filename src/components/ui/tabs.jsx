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
              'shrink-0 whitespace-nowrap rounded-sm px-3 font-medium transition-[color,background-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
              size === 'sm' ? 'h-7 text-small' : 'h-8 text-sm',
              // The selected tab: petrol text on a raised background; its colours fade in softly (150ms).
              // Dark mode: the background is a soft petrol tint (a card colour would look sunken there).
              // The other tabs: grey text; on hover a faint background and darker text.
              isActive
                ? 'bg-card text-accent shadow-sm dark:bg-accent-soft dark:text-accent dark:shadow-none'
                : 'text-muted-foreground hover:bg-card/70 hover:text-foreground',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
