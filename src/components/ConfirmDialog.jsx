// Main purpose: Ask the user to confirm an action before it runs.
import { Loader2Icon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

// Asks before an important change. onConfirm runs the real API call; the
// dialog stays open (and shows progress) until it finishes.
export function ConfirmDialog({ open, onOpenChange, title, description, confirmText = 'Confirm', destructive = false, isWorking = false, onConfirm, children }) {
  return (
    // Block closing while the action is still running.
    <Dialog open={open} onOpenChange={(next) => !isWorking && onOpenChange(next)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        {/* Extra content shown between the header and the buttons. */}
        {children ? <DialogBody>{children}</DialogBody> : null}
        <DialogFooter>
          {/* Disable both buttons while work is in progress. */}
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isWorking}>
            Cancel
          </Button>
          <Button variant={destructive ? 'destructive' : 'default'} onClick={onConfirm} disabled={isWorking}>
            {isWorking ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
            {confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
