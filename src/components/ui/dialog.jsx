// Main purpose: Shows pop-up dialogs and slide-in panels.
import { XIcon } from 'lucide-react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

export const Dialog = DialogPrimitive.Root
export const DialogTrigger = DialogPrimitive.Trigger
export const DialogClose = DialogPrimitive.Close

// The dark layer behind a dialog. It fades in and out.
function DialogOverlay({ className, ...props }) {
  return (
    <DialogPrimitive.Overlay
      className={cn('fixed inset-0 z-50 bg-[#050505]/55 backdrop-blur-[2px] data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out dark:bg-[#030a08]/75', className)}
      {...props}
    />
  )
}

// The dialog box. It grows very slightly into place when it opens
// (animations: src/index.css; they switch off for reduced motion).
// Dark mode: a clearer border, a hairline of light on the top edge and a deeper
// shadow, so the dialog stands out from the page behind it.
export function DialogContent({ className, children, showClose = true, ...props }) {
  return (
    <DialogPrimitive.Portal>
      <DialogOverlay />
      <DialogPrimitive.Content
        className={cn(
          'fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100svh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-border/90 bg-popover text-popover-foreground shadow-[var(--shadow-raised)] outline-none dark:border-border data-[state=open]:animate-dialog-in data-[state=closed]:animate-dialog-out',
          className,
        )}
        {...props}
      >
        {children}
        {showClose ? (
          <DialogPrimitive.Close className="absolute top-3.5 right-3.5 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            <XIcon className="size-4" />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        ) : null}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

// Top area of a dialog that holds the title and description.
export function DialogHeader({ className, ...props }) {
  return <div className={cn('flex flex-col gap-1.5 border-b border-border/80 px-5 py-4 pr-12', className)} {...props} />
}

// Scrollable middle area of a dialog.
export function DialogBody({ className, ...props }) {
  return <div className={cn('overflow-y-auto px-5 py-4', className)} {...props} />
}

// Bottom area of a dialog, usually holding action buttons.
export function DialogFooter({ className, ...props }) {
  return <div className={cn('flex flex-col-reverse gap-2 border-t border-border/80 bg-muted/30 px-5 py-3.5 sm:flex-row sm:justify-end', className)} {...props} />
}

// Main heading shown at the top of a dialog.
export function DialogTitle({ className, ...props }) {
  return <DialogPrimitive.Title className={cn('font-display text-lg leading-snug font-semibold tracking-[-0.015em]', className)} {...props} />
}

// Short supporting text shown under a dialog title.
export function DialogDescription({ className, ...props }) {
  return <DialogPrimitive.Description className={cn('text-small leading-relaxed text-muted-foreground', className)} {...props} />
}

// A panel that slides in from the left (mobile navigation).
export function SheetContent({ className, children, title, ...props }) {
  return (
    <DialogPrimitive.Portal>
      <DialogOverlay />
      <DialogPrimitive.Content
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground shadow-2xl outline-none data-[state=open]:animate-sheet-in data-[state=closed]:animate-sheet-out',
          className,
        )}
        {...props}
      >
        <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
        <DialogPrimitive.Description className="sr-only">Main navigation</DialogPrimitive.Description>
        {children}
        <DialogPrimitive.Close className="absolute top-3.5 right-3 rounded-lg p-1.5 text-sidebar-muted transition-colors hover:bg-sidebar-hover hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-foreground/60 focus-visible:outline-none">
          <XIcon className="size-4" />
          <span className="sr-only">Close menu</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}
