// Main purpose: Builds a pop-up menu with selectable actions and options.
import { CheckIcon } from 'lucide-react'
import { DropdownMenu as MenuPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

// Root wrapper that controls whether the dropdown menu is open.
export const DropdownMenu = MenuPrimitive.Root
// Element that opens the menu when clicked.
export const DropdownMenuTrigger = MenuPrimitive.Trigger
// Groups related menu items together.
export const DropdownMenuGroup = MenuPrimitive.Group
// Groups radio-style menu options so only one can be selected.
export const DropdownMenuRadioGroup = MenuPrimitive.RadioGroup

// Floating panel that holds the dropdown menu items.
export function DropdownMenuContent({ className, sideOffset = 6, align = 'end', ...props }) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Content
        sideOffset={sideOffset}
        align={align}
        // The menu drops down a few pixels from its button and fades out when it closes.
        // Dark mode: a clearer border, a hairline of light on top and a deeper shadow.
        className={cn(
          'z-50 min-w-44 origin-(--radix-dropdown-menu-content-transform-origin) overflow-hidden rounded-xl border border-border/90 bg-popover p-1.5 text-popover-foreground shadow-[0_18px_48px_-16px_rgb(5_5_5/0.35),0_2px_6px_rgb(5_5_5/0.06)] dark:border-border dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_20px_44px_-14px_rgb(0_0_0/0.65)] data-[state=open]:animate-menu-in data-[state=closed]:animate-menu-out',
          className,
        )}
        {...props}
      />
    </MenuPrimitive.Portal>
  )
}

// Shared styles used by both regular and radio menu items.
const itemClasses =
  'relative flex cursor-default items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium outline-none select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-accent-soft data-[highlighted]:text-accent-soft-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground data-[highlighted]:[&_svg]:text-accent'

// Standard clickable menu item. Use destructive for red warning actions.
export function DropdownMenuItem({ className, destructive = false, ...props }) {
  return <MenuPrimitive.Item className={cn(itemClasses, destructive && 'text-danger [&_svg]:text-danger', className)} {...props} />
}

// Menu option that shows a check mark when selected.
export function DropdownMenuRadioItem({ className, children, ...props }) {
  return (
    <MenuPrimitive.RadioItem className={cn(itemClasses, 'pr-8', className)} {...props}>
      {children}
      <span className="absolute right-2 flex items-center">
        <MenuPrimitive.ItemIndicator>
          <CheckIcon />
        </MenuPrimitive.ItemIndicator>
      </span>
    </MenuPrimitive.RadioItem>
  )
}

// Small heading that labels a group of menu items.
export function DropdownMenuLabel({ className, ...props }) {
  return <MenuPrimitive.Label className={cn('px-2.5 py-2 text-xs font-semibold tracking-[0.02em] text-muted-foreground', className)} {...props} />
}

// Thin line that divides groups of menu items.
export function DropdownMenuSeparator({ className, ...props }) {
  return <MenuPrimitive.Separator className={cn('-mx-1.5 my-1.5 h-px bg-border/80', className)} {...props} />
}
