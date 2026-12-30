// Main purpose: Renders the task list search, layout switch and filter panel.
// The filter controls of the task list.
//   TaskFilterBar    Clear filters, the List / Cards switch and the Filters
//                    button (with the number of filters in use); sits next to
//                    the status tabs
//   TaskFilterPanel  the collapsible panel: priority, deadline, employee and
//                    department, with visible labels
// The filters themselves live in the address bar (TasksPage).
import { ChevronDownIcon, LayoutGridIcon, ListIcon, SlidersHorizontalIcon, XIcon } from 'lucide-react'
import { SearchBox } from '@/components/ListToolbar'
import { Button } from '@/components/ui/button'
import { NativeSelect } from '@/components/ui/input'
import { cn } from '@/lib/utils'

const LAYOUTS = [
  { value: 'list', label: 'List view', Icon: ListIcon },
  { value: 'cards', label: 'Card view', Icon: LayoutGridIcon },
]

// The two-button switch between the list (rows) and the card grid.
function LayoutSwitch({ value, onChange }) {
  return (
    <div role="group" aria-label="Layout" className="inline-flex items-center rounded-lg border bg-muted/40 p-0.5">
      {LAYOUTS.map((layout) => {
        const isActive = value === layout.value
        return (
          <button
            key={layout.value}
            type="button"
            onClick={() => onChange(layout.value)}
            aria-pressed={isActive}
            aria-label={layout.label}
            title={layout.label}
            className={cn(
              'inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
              isActive && 'bg-card text-foreground shadow-xs',
            )}
          >
            <layout.Icon className="size-4" aria-hidden="true" />
          </button>
        )
      })}
    </div>
  )
}

// Search box, clear button, layout switch and Filters button.
export function TaskFilterBar({
  isOpen,
  onToggle,
  activeCount,
  showClear,
  onClear,
  layout,
  onLayoutChange,
  search,
  onSearchChange,
  searchResetCount,
}) {
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5 border-t px-2 py-2 sm:border-t-0 sm:py-0 sm:pl-1">
      <SearchBox key={searchResetCount} value={search} onChange={onSearchChange} placeholder="Search task title" label="Search tasks" />
      {showClear ? (
        <Button variant="ghost" size="sm" onClick={onClear} className="text-muted-foreground">
          <XIcon aria-hidden="true" />
          Clear
        </Button>
      ) : null}
      <LayoutSwitch value={layout} onChange={onLayoutChange} />
      <Button variant={isOpen ? 'secondary' : 'outline'} size="sm" onClick={onToggle} aria-expanded={isOpen} aria-controls="taskFilterPanel">
        <SlidersHorizontalIcon aria-hidden="true" />
        Filters
        {activeCount > 0 ? (
          <span className="min-w-5 rounded-md bg-accent px-1.5 py-0.5 text-center text-[11px] leading-none font-semibold text-accent-foreground tabular-nums">{activeCount}</span>
        ) : null}
        <ChevronDownIcon className={cn('transition-transform', isOpen && 'rotate-180')} aria-hidden="true" />
      </Button>
    </div>
  )
}

// One labelled select of the panel. options: [{ value, label }]
function PanelSelect({ id, label, value, onChange, options }) {
  const isUsed = value !== ''
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-muted-foreground">
        {label}
      </label>
      <NativeSelect id={id} value={value} onChange={(event) => onChange(event.target.value)} className={cn(isUsed && 'border-accent/60')}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </NativeSelect>
    </div>
  )
}

// filters: [{ id, label, value, options, onChange }], only the ones this person may use.
// isOpen: false hides the panel (it stays in the page, so the Filters button can point to it).
export function TaskFilterPanel({ filters, isOpen }) {
  return (
    <div id="taskFilterPanel" hidden={!isOpen} className="grid gap-3 border-b bg-muted/20 px-3 py-3 sm:grid-cols-2 sm:px-4 lg:grid-cols-4">
      {filters.map((filter) => (
        <PanelSelect key={filter.id} id={filter.id} label={filter.label} value={filter.value} onChange={filter.onChange} options={filter.options} />
      ))}
    </div>
  )
}
