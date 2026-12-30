// Main purpose: Provides styled text inputs, text areas, and select fields.
import { cn } from '@/lib/utils'

// Shared styles for all form fields.
// Fields sit cleanly on white cards, with a clear neutral edge and a deep
// forest-green focus ring. Contrast remains strong in both themes.
const fieldClasses =
  'w-full min-w-0 rounded-lg border border-input/85 bg-card px-3 text-sm text-foreground shadow-[inset_0_1px_2px_rgb(5_5_5/0.04)] outline-none transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-muted-foreground/85 hover:border-accent/55 focus-visible:border-accent focus-visible:ring-[3px] focus-visible:ring-ring/20 dark:bg-background/70 dark:shadow-[inset_0_1px_2px_rgb(0_0_0/0.18)] disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-danger aria-invalid:focus-visible:ring-danger/20'

// Single-line text input field.
export function Input({ className, type = 'text', ...props }) {
  return <input data-slot="input" type={type} className={cn(fieldClasses, 'h-9 py-1', className)} {...props} />
}

// Multi-line text box for longer answers.
export function Textarea({ className, rows = 3, ...props }) {
  return <textarea data-slot="textarea" rows={rows} className={cn(fieldClasses, 'min-h-24 resize-y py-2', className)} {...props} />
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
