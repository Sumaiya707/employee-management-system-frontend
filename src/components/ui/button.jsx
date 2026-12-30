// Main purpose: Provides a reusable button with different styles and sizes.
import { cva } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import { cn } from '@/lib/utils'

// cva creates different button styles depending on the variant and size.
// ESLint normally prefers this file to export React components only.
// This export is intentional because other files may also need these styles.
// eslint-disable-next-line react-refresh/only-export-components
export const buttonVariants = cva(
  // Tailwind CSS classes applied to every button, regardless of its variant.
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold tracking-[-0.01em] whitespace-nowrap transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    // variant controls the button's appearance.
    // For example: variant="outline" gives it an outlined design.
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow-[0_1px_2px_rgb(5_5_5/0.18),inset_0_1px_0_rgb(255_255_255/0.12)] hover:bg-primary-hover hover:shadow-[0_6px_16px_-8px_rgb(5_5_5/0.55)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.1)] dark:hover:shadow-[0_6px_16px_-8px_rgb(0_0_0/0.55)]',
        accent: 'bg-accent text-accent-foreground shadow-[0_1px_2px_rgb(5_5_5/0.12)] hover:bg-accent-hover dark:shadow-[0_1px_2px_rgb(0_0_0/0.24)]',
        outline:
          'border border-input/85 bg-card/85 text-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.45)] hover:border-accent/55 hover:bg-card hover:text-primary dark:bg-card/55 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.04)] dark:hover:bg-card',
        secondary: 'border border-border/70 bg-secondary text-secondary-foreground hover:border-accent/35 hover:bg-secondary/80',
        ghost: 'text-body hover:bg-muted/80 hover:text-foreground',
        row: 'font-medium text-muted-foreground hover:bg-muted/80 hover:text-foreground max-lg:px-2',
        'row-danger': 'font-medium text-danger hover:bg-danger-soft hover:text-danger max-lg:px-2',
        destructive: 'bg-danger text-white hover:bg-danger/90 dark:text-background',
        'destructive-outline': 'border border-danger/35 bg-card text-danger hover:bg-danger-soft',
        link: 'h-auto px-0 text-accent underline-offset-4 hover:text-accent-hover hover:underline',
      },

      // size controls how tall and wide the button appears.
      size: {
        default: 'h-9 px-4',
        sm: 'h-8 px-3 text-[13px]',
        lg: 'h-11 px-5',
        icon: 'size-9',
        'icon-sm': 'size-8',
      },
    },

    // If a developer doesn't provide a variant or size,
    // cva automatically uses the default variant and default size.
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

// This reusable component creates the actual button used throughout PeopleDesk.
export function Button({ className, variant, size, asChild = false, type, ...props }) {

  // Normally render a real HTML button.
  // If asChild is true, use Radix Slot so the child element receives the button's props and styles.
  const Component = asChild ? Slot.Root : 'button'

  return (
    <Component
      // Adds a marker to identify this element as a button in the HTML.
      data-slot="button"

      // A normal HTML button inside a form can submit the form by default.
      // Here, it only submits when the developer explicitly sets type="submit".
      // Slot receives no button type because the child may be a link.
      type={asChild ? undefined : type || 'button'}

      // cva selects the correct styles using variant and size.
      // cn combines those styles with any extra classes passed through className.
      className={cn(buttonVariants({ variant, size }), className)}

      // Passes other properties such as onClick, disabled and children to the element.
      {...props}
    />
  )
}