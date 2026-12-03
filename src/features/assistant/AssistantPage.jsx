// AI Assistant page: /assistant (a new chat) and /assistant/:conversationId.
//
// One assistant for every role. What it can answer depends only on the user's
// own PeopleDesk permissions, which the backend checks for every question.
// Large screens: the conversation list on the left, the chat on the right.
// Small screens: the chat, with a "Chats" button that opens the list.
import { HistoryIcon } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ChatPanel } from './ChatPanel'
import { ConversationList } from './ConversationList'

export default function AssistantPage() {
  const { conversationId } = useParams()
  const [chatsOpen, setChatsOpen] = useState(false)

  return (
    <>
      <PageHeader
        title="AI Assistant"
        description="Ask about your PeopleDesk information. The assistant only uses what you are allowed to see, and it never changes anything."
        actions={
          <Button variant="outline" className="lg:hidden" onClick={() => setChatsOpen(true)}>
            <HistoryIcon aria-hidden="true" />
            Chats
          </Button>
        }
      />

      <div className="flex gap-6">
        <Card className="hidden h-[calc(100svh-14rem)] min-h-[26rem] w-72 shrink-0 overflow-hidden lg:block">
          <ConversationList activeId={conversationId} />
        </Card>
        <div className="min-w-0 flex-1">
          {/* A new key for every conversation: the chat starts fresh when another one is opened. */}
          <ChatPanel key={conversationId || 'new'} conversationId={conversationId || null} />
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
