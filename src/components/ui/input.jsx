import { cn } from '@/lib/utils'

// Deep Pine: fields use the page colour, so they look set into the card or
// dialog. The stronger input border keeps the control edge visible in both
// themes; the placeholder uses the full secondary text colour for readability.
const fieldClasses =
  'w-full min-w-0 rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-none outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 dark:bg-background disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-danger aria-invalid:focus-visible:ring-danger/25'

export function Input({ className, type = 'text', ...props }) {
  return <input data-slot="input" type={type} className={cn(fieldClasses, 'h-9 py-1', className)} {...props} />
}

export function Textarea({ className, rows = 3, ...props }) {
  return <textarea data-slot="textarea" rows={rows} className={cn(fieldClasses, 'min-h-20 resize-y py-2', className)} {...props} />
}

// A styled native <select>: fully keyboard and screen-reader accessible, and
// it works with React Hook Form's register() without extra code.
// "select-arrow" (src/index.css) draws the down arrow on the right.
export function NativeSelect({ className, children, ...props }) {
  return (
    <select data-slot="select" className={cn(fieldClasses, 'select-arrow h-9 appearance-none pr-9', className)} {...props}>
      {children}
    </select>
  )
}
