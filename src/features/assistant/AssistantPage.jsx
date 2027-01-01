// এই ফাইল PeopleDesk-এর AI Assistant page-এর main layout তৈরি করে।
// এখানে conversation list এবং AI chat panel দেখায়।
import { useState } from 'react'
import { useParams } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ChatPanel } from './ChatPanel'
import { ConversationList } from './ConversationList'

// ********** AI ASSISTANT PAGE **********
// AI Assistant-এর conversation এবং chat panel একসাথে দেখায়।
export default function AssistantPage() {

  // URL থেকে conversation ID নেয়।
  // কোন conversation open আছে তা বুঝতে সাহায্য করে*************।
  const { conversationId } = useParams()

  // ছোট screen-এ conversation list dialog open বা close রাখে।
  const [chatsOpen, setChatsOpen] = useState(false)

  return (
    <>
      {/* ********** MAIN PAGE LAYOUT ********** */}
      {/* App header বাদ দিয়ে বাকি screen জুড়ে AI Assistant page রাখে। */}
      <div className="flex h-[calc(100svh-3.75rem)] flex-col">

        {/* ********** PAGE HEADER ******************* */}
        {/* Page-এর উপরে AI Assistant title দেখায়**********************। */}
        <div className="shrink-0 px-4 pt-4 sm:px-6 lg:px-8 lg:pt-5">
          <PageHeader title="AI Assistant" />
        </div>

        {/* Chat এবং conversation list-এর জন্য বাকি জায়গা রাখে। */}
        <div className="flex min-h-0 flex-1">

          {/* ********** CONVERSATION SIDEBAR ********** */}
          {/* বড় screen-এ বাম পাশে আগের conversation-এর list দেখায়। */}
          <aside className="hidden w-56 shrink-0 border-r bg-sidebar xl:block">
            <ConversationList activeId={conversationId} />
          </aside>

          {/* ********** CHAT PANEL ********** */}
          {/* ডান পাশে selected conversation-এর chat দেখায়। */}
          <div className="min-w-0 flex-1">

            {/* Conversation change হলে ChatPanel নতুন করে load হয়।
                Conversation ID না থাকলে নতুন chat open হয়********************। */}
            <ChatPanel
              key={conversationId || 'new'}
              conversationId={conversationId || null}
              onShowChats={() => setChatsOpen(true)}
            />
          </div>
        </div>
      </div>

      {/* ********** MOBILE CONVERSATION DIALOG ********** */}
      {/* ছোট screen-এ button চাপলে conversation list popup হিসেবে দেখায়। */}
      <Dialog open={chatsOpen} onOpenChange={setChatsOpen}>
        <DialogContent className="h-[70svh] max-w-sm">

          {/* Popup-এর title এবং description দেখায়। */}
          <DialogHeader>
            <DialogTitle>Your conversations</DialogTitle>
            <DialogDescription>
              Only you can see these.
            </DialogDescription>
          </DialogHeader>

          {/* Popup-এর ভিতরে আগের conversation-এর list দেখায়। */}
          <div className="min-h-0 flex-1">
            <ConversationList
              activeId={conversationId}
              onNavigate={() => setChatsOpen(false)}
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
