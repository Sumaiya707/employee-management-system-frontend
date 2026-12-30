// Main purpose: Provide shared search, filter, and toolbar controls for list pages.
import { SearchIcon, XIcon } from 'lucide-react'
import { useEffect, useEffectEvent, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input, NativeSelect } from '@/components/ui/input'
import { cn } from '@/lib/utils'

// How long typing must pause before the search is applied.
const SEARCH_DELAY_MS = 350

// Search box that waits for typing to pause before asking the backend.
//   value     the search currently in the address bar
//   onChange  writes a new search into the address bar
// Pages give this box a `key`; changing the key ("Clear filters") makes React
// start a fresh box, which also drops any half-typed text.
export function SearchBox({ value, onChange, placeholder, label = 'Search' }) {
  // What is typed in the box. While typing it can be ahead of the address bar.
  const [text, setText] = useState(value)
  // The typed text once typing has paused: this is what gets searched.
  const [waitedText, setWaitedText] = useState(value)

  // Copy the typed text into waitedText once typing pauses.
  useEffect(() => {
    const timer = setTimeout(() => setWaitedText(text), SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [text])

  // When the search in the address bar changes, decide whether the box must
  // follow it. React's recommended way to update state when a prop changes:
  // compare with the value from the previous render (no effect needed).
  const [previousValue, setPreviousValue] = useState(value)
  if (value !== previousValue) {
    setPreviousValue(value)
    // If it is not our own search arriving there, it changed from outside
    // (for example "Clear filters"): show it in the box.
    if (value !== waitedText.trim()) {
      setText(value)
      setWaitedText(value)
    }
  }

  // Writes the search into the address bar if it is different. This is an
  // "effect event": it always sees the newest value and onChange, but it does
  // not make the effect below run again when they change.
  const applySearch = useEffectEvent((searchText) => {
    if (searchText !== value) {
      onChange(searchText)
    }
  })

  // Runs only when the paused text changes.
  useEffect(() => {
    applySearch(waitedText.trim())
  }, [waitedText])

  return (
    <div className="relative col-span-2 w-full sm:w-64">
      <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <Input type="search" value={text} onChange={(event) => setText(event.target.value)} placeholder={placeholder} aria-label={label} maxLength={100} className="pl-9" />
    </div>
  )
}

// A labelled filter <select>. options: [{ value, label }]
export function FilterSelect({ id, label, value, onChange, options, className }) {
  return (
    <div className={cn('w-full sm:w-auto', className)}>
      {/* The label is visually hidden but still read by screen readers. */}
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <NativeSelect id={id} value={value} onChange={(event) => onChange(event.target.value)} className="sm:w-44">
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </NativeSelect>
    </div>
  )
}

// Phones: filters in two columns; a lone or odd last item takes the whole row.
// From 640px: one wrapping row.
// Every button in the bar is 36px high ([&_[data-slot=button]]:h-9), the same as
// the search box, the selects and the status tabs, so the controls line up.
// "Clear filters" (only while a filter is in use) sits on its own short line at the
// right, so it never pushes the page's own right-hand controls (e.g. Sort) around.
export function ListToolbar({ children, onClear, showClear }) {
  return (
    <div className="grid grid-cols-2 items-end gap-x-3 gap-y-3 border-b border-border/80 bg-muted/15 p-4 sm:flex sm:flex-row sm:flex-wrap sm:items-center sm:px-5 [&_[data-slot=button]]:h-9 [&>*:last-child:nth-child(odd)]:col-span-2">
      {children}
      {/* Show the Clear filters button only while a filter is active. */}
      {showClear ? (
        <div className="col-span-2 flex justify-end sm:basis-full">
          <Button variant="ghost" size="sm" onClick={onClear} className="text-muted-foreground hover:text-foreground">
            <XIcon aria-hidden="true" />
            Clear filters
          </Button>
        </div>
      ) : null}
    </div>
  )
}
