
// এই file AI Assistant-এর conversation title পরিবর্তন করার dialog দেখায়।
// User নতুন title লিখে Save করলে সেটি parent component-এ পাঠায়।

import { Loader2Icon } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

// Backend-এর title limit অনুযায়ী সর্বোচ্চ ১০০ character রাখা হয়েছে*********।
const TITLE_MAX_LENGTH = 100

// Rename dialog-এর input এবং Save/Cancel action manage করে**************।
export function RenameDialog({ open, onOpenChange, currentTitle, onSave, isSaving }) {
  // Input field-এ নতুন title রাখে।
  const [title, setTitle] = useState(currentTitle)

  // Title-এর শুরু ও শেষের extra space বাদ দেয়।
  const trimmed = title.trim()

  // Form submit হলে title check করে parent component-এ পাঠায়।
  function submit(event) {
    event.preventDefault()

    // Title খালি না হলে এবং ১০০ character-এর মধ্যে থাকলে Save করে।
    if (trimmed.length > 0 && trimmed.length <= TITLE_MAX_LENGTH) {
      onSave(trimmed)
    }
  }

  return (
    // Save চলার সময় dialog close হতে দেয় না।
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

            {/* এখানে নতুন conversation title লেখা হয়। */}
            <Input id="conversation-title" value={title} maxLength={TITLE_MAX_LENGTH} onChange={(event) => setTitle(event.target.value)} autoFocus />

            {/* Title খালি থাকলে validation message দেখায়। */}
            {trimmed.length === 0 ? <p className="mt-1.5 text-xs text-danger">Title is required.</p> : null}
          </DialogBody>

          <DialogFooter>
            {/* Cancel করলে dialog close হয়। */}
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
              Cancel
            </Button>

            {/* Save click করলে submit function চলে। */}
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
