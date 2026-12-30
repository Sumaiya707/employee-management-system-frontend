// Main purpose: Page layout for the AI Assistant and its conversations.
// AI Assistant page: /assistant (a new chat) and /assistant/:conversationId.
//
// One assistant for every role. What it can answer depends only on the user's
// own PeopleDesk permissions, which the backend checks for every question.
// The chat fills the whole space under the header; only its messages scroll.
// Wide screens: the conversation list on the left, the chat on the right.
// Smaller screens: the chat, with a button that opens the list.
import { useState } from 'react'
import { useParams } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ChatPanel } from './ChatPanel'
import { ConversationList } from './ConversationList'

// Main page component that shows the active chat and conversation list.
export default function AssistantPage() {
  // Read the selected conversation id from the address bar.
  const { conversationId } = useParams()
  const [chatsOpen, setChatsOpen] = useState(false)

  return (
    <>
      {/* 3.75rem is the height of the app header above. The page header sits in
          the same padded top area as every other page; the chat fills the rest. */}
      <div className="flex h-[calc(100svh-3.75rem)] flex-col">
        <div className="shrink-0 px-4 pt-4 sm:px-6 lg:px-8 lg:pt-5">
          <PageHeader title="AI Assistant" />
        </div>
        <div className="flex min-h-0 flex-1">
          <aside className="hidden w-56 shrink-0 border-r bg-sidebar xl:block">
            <ConversationList activeId={conversationId} />
          </aside>
          <div className="min-w-0 flex-1">
            {/* A new key for every conversation: the chat starts fresh when another one is opened. */}
            <ChatPanel key={conversationId || 'new'} conversationId={conversationId || null} onShowChats={() => setChatsOpen(true)} />
          </div>
        </div>
      </div>

      <Dialog open={chatsOpen} onOpenChange={setChatsOpen}>
        <DialogContent className="h-[70svh] max-w-sm">
          <DialogHeader>
            <DialogTitle>Your conversations</DialogTitle>
            <DialogDescription>Only you can see these.</DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1">
            <ConversationList activeId={conversationId} onNavigate={() => setChatsOpen(false)} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
