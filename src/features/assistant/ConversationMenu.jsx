// Main purpose: Menu for pinning, renaming and deleting a conversation.
// The three-dot menu of ONE AI Assistant conversation: Pin / Unpin, Rename, Delete.
// Used for every conversation in the list and in the header of the open chat.
//
// The buttons are only a convenience: the backend itself checks that the
// conversation belongs to the logged-in user for every one of these actions.
import { EllipsisIcon, PencilIcon, PinIcon, PinOffIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { normalizeError } from '@/lib/apiError'
import { cn } from '@/lib/utils'
import { useDeleteConversationMutation, usePinConversationMutation, useRenameConversationMutation } from './assistantApi'
import { RenameDialog } from './RenameDialog'

// conversation:     { id, title, pinned }
// isActive:         true when this conversation is open on the page (after deleting
//                   it, the page goes back to a new chat)
// onDeleted:        optional, called after a successful delete
// triggerClassName: extra classes for the three-dot button
// Main menu component that connects actions to their dialogs and API calls.
export function ConversationMenu({ conversation, isActive, onDeleted, triggerClassName }) {
  const navigate = useNavigate()
  const [renameOpen, setRenameOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [pinConversation] = usePinConversationMutation()
  const [renameConversation, renameRequest] = useRenameConversationMutation()
  const [deleteConversation, deleteRequest] = useDeleteConversationMutation()

  // Pin or unpin the conversation and show the result.
  async function togglePin() {
    const pinned = !conversation.pinned
    try {
      await pinConversation({ id: conversation.id, pinned: pinned }).unwrap()
      toast.success(pinned ? 'Conversation pinned' : 'Conversation unpinned')
    } catch (error) {
      toast.error(pinned ? 'Conversation not pinned' : 'Conversation not unpinned', { description: normalizeError(error).message })
    }
  }

  async function saveTitle(newTitle) {
    try {
      await renameConversation({ id: conversation.id, title: newTitle }).unwrap()
      setRenameOpen(false)
      toast.success('Conversation renamed')
    } catch (error) {
      toast.error('Conversation not renamed', { description: normalizeError(error).message })
    }
  }

  async function confirmDelete() {
    try {
      await deleteConversation(conversation.id).unwrap()
      setDeleteOpen(false)
      toast.success('Conversation deleted')
      if (onDeleted) {
        onDeleted()
      }
      if (isActive) {
        navigate('/assistant')
      }
    } catch (error) {
      toast.error('Conversation not deleted', { description: normalizeError(error).message })
    }
  }

  return (
    <>
      {/* modal={false}: the menu must not block the dialog it opens. */}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            className={cn('text-muted-foreground hover:text-foreground data-[state=open]:bg-muted data-[state=open]:text-foreground', triggerClassName)}
            aria-label={'Options for conversation: ' + conversation.title}
          >
            <EllipsisIcon aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="min-w-40">
          <DropdownMenuItem onSelect={togglePin}>
            {conversation.pinned ? <PinOffIcon aria-hidden="true" /> : <PinIcon aria-hidden="true" />}
            {conversation.pinned ? 'Unpin' : 'Pin'}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setRenameOpen(true)}>
            <PencilIcon aria-hidden="true" />
            Rename
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem destructive onSelect={() => setDeleteOpen(true)}>
            <Trash2Icon aria-hidden="true" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <RenameDialog
        key={renameOpen ? 'open' : 'closed'}
        open={renameOpen}
        onOpenChange={setRenameOpen}
        currentTitle={conversation.title}
        onSave={saveTitle}
        isSaving={renameRequest.isLoading}
      />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this conversation?"
        description={'"' + conversation.title + '" and all its messages will be deleted permanently. This cannot be undone. It does not give back any questions used today.'}
        confirmText="Delete"
        destructive
        isWorking={deleteRequest.isLoading}
        onConfirm={confirmDelete}
      />
    </>
  )
}
