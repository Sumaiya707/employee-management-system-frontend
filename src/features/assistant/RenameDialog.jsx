// Main purpose: Dialog for renaming an AI Assistant conversation.
// The "Rename conversation" dialog of the AI Assistant.
import { Loader2Icon } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

// The same limit as the backend (models/AiConversation.js).
const TITLE_MAX_LENGTH = 100

// Form dialog that edits and saves a conversation title.
export function RenameDialog({ open, onOpenChange, currentTitle, onSave, isSaving }) {
  const [title, setTitle] = useState(currentTitle)
  const trimmed = title.trim()

  // Save only when the trimmed title is valid.
  function submit(event) {
    event.preventDefault()
    if (trimmed.length > 0 && trimmed.length <= TITLE_MAX_LENGTH) {
      onSave(trimmed)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !isSaving && onOpenChange(next)}>
      <DialogContent className="max-w-md">
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>Rename conversation</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <label htmlFor="conversation-title" className="mb-1.5 block text-sm font-medium">
              Title
            </label>
            <Input id="conversation-title" value={title} maxLength={TITLE_MAX_LENGTH} onChange={(event) => setTitle(event.target.value)} autoFocus />
            {trimmed.length === 0 ? <p className="mt-1.5 text-xs text-danger">Title is required.</p> : null}
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving || trimmed.length === 0}>
              {isSaving ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
