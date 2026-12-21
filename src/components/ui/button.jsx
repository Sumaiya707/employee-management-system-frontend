import { cva } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import { cn } from '@/lib/utils'

// eslint-disable-next-line react-refresh/only-export-components
export const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold tracking-[-0.01em] whitespace-nowrap transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        // Main actions use the deepest teal in light mode and a grounded,
        // jewel-toned teal in dark mode. Both keep warm cream labels readable.
        default:
          'bg-primary text-primary-foreground shadow-[0_1px_2px_rgb(7_39_43/0.18),inset_0_1px_0_rgb(255_255_255/0.12)] hover:bg-primary-hover hover:shadow-[0_6px_16px_-8px_rgb(7_39_43/0.55)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.1)]',
        accent: 'bg-accent text-accent-foreground shadow-[0_1px_2px_rgb(7_39_43/0.12)] hover:bg-accent-hover',
        outline:
          'border border-input/85 bg-card/85 text-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.45)] hover:border-accent/55 hover:bg-card hover:text-primary dark:bg-card/55 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.04)] dark:hover:bg-card',
        secondary: 'border border-border/70 bg-secondary text-secondary-foreground hover:border-accent/35 hover:bg-secondary/80',
        ghost: 'text-body hover:bg-muted/80 hover:text-foreground',
        // Quiet buttons inside table rows (Edit, Deactivate, Delete).
        // In tables the label is "sr-only lg:not-sr-only": icon only below 1024px,
        // where max-lg:px-2 makes the button square.
        row: 'font-medium text-muted-foreground hover:bg-muted/80 hover:text-foreground max-lg:px-2',
        'row-danger': 'font-medium text-danger hover:bg-danger-soft hover:text-danger max-lg:px-2',
        // Dark mode: dark text (the page colour) on the soft red, which is easier to read.
        destructive: 'bg-danger text-white hover:bg-danger/90 dark:text-background',
        'destructive-outline': 'border border-danger/35 bg-card text-danger hover:bg-danger-soft',
        link: 'h-auto px-0 text-accent underline-offset-4 hover:text-accent-hover hover:underline',
      },
      size: {
        default: 'h-9 px-4',
        sm: 'h-8 px-3 text-[13px]',
        lg: 'h-11 px-5',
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
