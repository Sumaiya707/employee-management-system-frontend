
// এই file একটি conversation-এর three-dot menu manage করে।
// এখান থেকে conversation Pin, Unpin, Rename এবং Delete করা যায়।
// ConversationList এবং ChatPanel-এর header-এ এই component ব্যবহার করা হয়।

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

// conversation = যে conversation-এর menu open হয়েছে।
// isActive = conversation-টি বর্তমানে open আছে কি না।
// onDeleted = delete সফল হলে parent component-কে জানায়।
// triggerClassName = three-dot button-এর extra styling।
export function ConversationMenu({ conversation, isActive, onDeleted, triggerClassName }) {
  const navigate = useNavigate()

  // Rename এবং Delete dialog open/close control করে**************।
  const [renameOpen, setRenameOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  // Backend API call করার জন্য mutation hooks।
  const [pinConversation] = usePinConversationMutation()
  const [renameConversation, renameRequest] = useRenameConversationMutation()
  const [deleteConversation, deleteRequest] = useDeleteConversationMutation()

  // Conversation-এর বর্তমান pin status উল্টে দেয়*****************।
  // অর্থাৎ pinned থাকলে Unpin, না থাকলে Pin করে।
  async function togglePin() {
    const pinned = !conversation.pinned

    try {
      await pinConversation({ id: conversation.id, pinned: pinned }).unwrap()
      toast.success(pinned ? 'Conversation pinned' : 'Conversation unpinned')
    } catch (error) {
      toast.error(pinned ? 'Conversation not pinned' : 'Conversation not unpinned', { description: normalizeError(error).message })
    }
  }

  // নতুন title backend-এ save করে*******************।
  async function saveTitle(newTitle) {
    try {
      await renameConversation({ id: conversation.id, title: newTitle }).unwrap()
      setRenameOpen(false)
      toast.success('Conversation renamed')
    } catch (error) {
      toast.error('Conversation not renamed', { description: normalizeError(error).message })
    }
  }

  // Delete confirm করলে conversation এবং তার messages delete করে********************।
  async function confirmDelete() {
    try {
      await deleteConversation(conversation.id).unwrap()
      setDeleteOpen(false)
      toast.success('Conversation deleted')

      // Delete হওয়ার পর parent component-এর callback থাকলে সেটি চালায়।
      if (onDeleted) {
        onDeleted()
      }

      // বর্তমানে open conversation delete হলে নতুন chat page-এ যায়************************।
      if (isActive) {
        navigate('/assistant')
      }
    } catch (error) {
      toast.error('Conversation not deleted', { description: normalizeError(error).message })
    }
  }

  return (
    <>
      {/* Three-dot button click করলে action menu open হয়। */}
      {/* modal={false} রাখায় menu থেকে খোলা dialog-এর সাথে conflict হয় না। */}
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
          {/* Current pin status অনুযায়ী Pin অথবা Unpin দেখায়। */}
          <DropdownMenuItem onSelect={togglePin}>
            {conversation.pinned ? <PinOffIcon aria-hidden="true" /> : <PinIcon aria-hidden="true" />}
            {conversation.pinned ? 'Unpin' : 'Pin'}
          </DropdownMenuItem>

          {/* Rename dialog open করে। */}
          <DropdownMenuItem onSelect={() => setRenameOpen(true)}>
            <PencilIcon aria-hidden="true" />
            Rename
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          {/* Delete করার আগে confirmation dialog open করে। */}
          <DropdownMenuItem destructive onSelect={() => setDeleteOpen(true)}>
            <Trash2Icon aria-hidden="true" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Conversation-এর নতুন title নেওয়ার dialog। */}
      <RenameDialog
        key={renameOpen ? 'open' : 'closed'}
        open={renameOpen}
        onOpenChange={setRenameOpen}
        currentTitle={conversation.title}
        onSave={saveTitle}
        isSaving={renameRequest.isLoading}
      />

      {/* Delete করার আগে user-এর confirmation নেয়। */}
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
