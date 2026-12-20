import { cva } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import { cn } from '@/lib/utils'

// eslint-disable-next-line react-refresh/only-export-components
export const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        // Main buttons: pine in light mode, pale sage in dark mode. The darker
        // hover token keeps the label readable in both themes.
        default: 'bg-primary text-primary-foreground hover:bg-primary-hover dark:bg-accent dark:text-accent-foreground dark:hover:bg-accent/90',
        accent: 'bg-accent text-accent-foreground hover:bg-primary-hover dark:hover:bg-accent/90',
        outline: 'border border-input bg-card text-foreground hover:bg-muted',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        ghost: 'text-foreground hover:bg-muted',
        // Quiet buttons inside table rows (Edit, Deactivate, Delete).
        // In tables the label is "sr-only lg:not-sr-only": icon only below 1024px,
        // where max-lg:px-2 makes the button square.
        row: 'text-muted-foreground hover:bg-muted hover:text-foreground max-lg:px-2',
        'row-danger': 'text-danger hover:bg-danger-soft hover:text-danger max-lg:px-2',
        // Dark mode: dark text (the page colour) on the soft red, which is easier to read.
        destructive: 'bg-danger text-white hover:bg-danger/90 dark:text-background',
        'destructive-outline': 'border border-danger/40 bg-card text-danger hover:bg-danger-soft',
        link: 'h-auto px-0 text-accent underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4',
        sm: 'h-8 px-3 text-[13px]',
        lg: 'h-10 px-5',
        icon: 'size-9',
        'icon-sm': 'size-8',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export function Button({ className, variant, size, asChild = false, type, ...props }) {
  const Component = asChild ? Slot.Root : 'button'
  return (
    <Component
      data-slot="button"
      // Plain buttons never submit a form by accident.
      type={asChild ? undefined : type || 'button'}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}
