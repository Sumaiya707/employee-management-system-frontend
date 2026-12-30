// Main purpose: Show read-only label and value pairs in a two-column grid.
import { cn } from '@/lib/utils'

// Read-only label/value pairs. items: [{ label, value, wide? }]
export function DetailList({ items, className }) {
  return (
    <dl className={cn('grid gap-x-6 gap-y-5 sm:grid-cols-2', className)}>
      {/* Wide items span both columns; empty values show a dash. */}
      {items.map((item) => (
        <div key={item.label} className={cn('min-w-0', item.wide && 'sm:col-span-2')}>
          <dt className="text-[11px] font-semibold tracking-[0.07em] text-muted-foreground uppercase">{item.label}</dt>
          <dd className="mt-1.5 text-sm leading-relaxed font-medium break-words text-foreground">{item.value === null || item.value === undefined || item.value === '' ? '—' : item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
