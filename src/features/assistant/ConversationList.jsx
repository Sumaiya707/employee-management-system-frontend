
// এই file AI Assistant-এর saved conversation গুলো list আকারে দেখায়।
// এখানে New chat, conversation open, Pin, Rename, Delete এবং pagination handle করা হয়।

import { MessageSquarePlusIcon } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ErrorState, LoadingRows } from '@/components/QueryState'
import { Button } from '@/components/ui/button'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useListConversationsQuery } from './assistantApi'
import { ConversationMenu } from './ConversationMenu'

// প্রতি page-এ সর্বোচ্চ ৩০টি conversation দেখাবে।
const PAGE_SIZE = 30

// একটি conversation-এর title, date এবং three-dot menu দেখায়***************।
function ConversationItem({ conversation, isActive, onNavigate, onDeleted }) {
  return (
    <li className="group relative">
      <Link
        to={'/assistant/' + conversation.id}
        onClick={onNavigate}
        aria-current={isActive ? 'page' : undefined}
        className={cn(
          'block rounded-md py-1.5 pr-9 pl-2.5 text-[13px] transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
          isActive ? 'bg-accent-soft text-accent-soft-foreground' : 'text-foreground',
        )}
      >
        {/* Conversation-এর নাম এবং last updated time দেখায়। */}
        <span className={cn('block truncate', isActive ? 'font-medium' : '')}>{conversation.title}</span>
        <span className="block text-[11px] text-muted-foreground">{formatDateTime(conversation.updatedAt)}</span>
      </Link>

      {/* এখান থেকে conversation Pin, Rename বা Delete করা যায়। */}
      <div className="absolute top-1/2 right-1 -translate-y-1/2">
        <ConversationMenu
          conversation={conversation}
          isActive={isActive}
          onDeleted={onDeleted}
          triggerClassName={cn(
            'size-7',
            !isActive &&
              'pointer-fine:opacity-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100 data-[state=open]:opacity-100',
          )}
        />
      </div>
    </li>
  )
}

// Pinned এবং Recent section-এর heading দেখায় ***************।
function SectionLabel({ children }) {
  return <p className="px-2.5 pt-2 pb-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{children}</p>
}

// activeId = বর্তমানে কোন conversation open আছে।
// onNavigate = conversation select করলে mobile dialog close করার function।
export function ConversationList({ activeId, onNavigate }) {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)

  // Backend থেকে current page-এর conversation গুলো নিয়ে আসে******************************।
  const list = useListConversationsQuery({ page: page, limit: PAGE_SIZE })

  // কোনো page-এর শেষ conversation delete হলে আগের page-এ ফিরে যায়**********************।
  function afterDelete() {
    if (list.data && list.data.items.length === 1 && page > 1) {
      setPage(page - 1)
    }
  }

  // Conversation গুলোকে Pinned এবং Recent দুই ভাগে রাখে।*****************
  const pinned = []
  const others = []

  if (list.data) {
    for (const conversation of list.data.items) {
      if (conversation.pinned) {
        pinned.push(conversation)
      } else {
        others.push(conversation)
      }
    }
  }

  // একটি section-এর conversation গুলো list আকারে দেখায়।*********************
  function renderItems(conversations) {
    return (
      <ul className="flex flex-col gap-0.5">
        {conversations.map((conversation) => (
          <ConversationItem
            key={conversation.id}
            conversation={conversation}
            isActive={conversation.id === activeId}
            onNavigate={onNavigate}
            onDeleted={afterDelete}
          />
        ))}
      </ul>
    )
  }

  // New chat click করলে নতুন chat page open করে**********************।
  function startNewChat() {
    navigate('/assistant')

    // Mobile dialog থেকে এলে dialog-টাও close করে।
    if (onNavigate) {
      onNavigate()
    }
  }

  return (
    <div className="flex h-full flex-col">
      {/* New chat button****************** */}
      <div className="p-3">
        <Button variant="outline" size="sm" className="w-full justify-start" onClick={startNewChat}>
          <MessageSquarePlusIcon aria-hidden="true" />
          New chat
        </Button>
      </div>

      {/* Conversation list এবং এর loading/error/empty states */}
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {list.isLoading ? <LoadingRows rows={4} className="px-1" /> : null}
        {list.isError ? <ErrorState error={list.error} onRetry={list.refetch} /> : null}

        {/* কোনো conversation না থাকলে এই message দেখায়******************। */}
        {list.data && list.data.items.length === 0 ? (
          <p className="px-2 py-6 text-center text-[13px] text-muted-foreground">No conversations yet. Ask your first question to start one.</p>
        ) : null}

        {/* Data পাওয়া গেলে Pinned এবং Recent conversation দেখায়। */}
        {list.data && list.data.items.length > 0 ? (
          <nav aria-label="Your conversations">
            {pinned.length > 0 ? (
              <>
                <SectionLabel>Pinned</SectionLabel>
                {renderItems(pinned)}
                {others.length > 0 ? <SectionLabel>Recent</SectionLabel> : null}
              </>
            ) : null}

            {renderItems(others)}
          </nav>
        ) : null}
      </div>

      {/* এক page-এর ৩০টি করে conversation দেখায়; Older/Newer দিয়ে page change করা যায়। */}
      {list.data && list.data.meta.totalPages > 1 ? (
        <div className="flex items-center justify-between gap-2 border-t px-3 py-2 text-xs text-muted-foreground">
          <Button variant="outline" size="sm" onClick={() => setPage(page - 1)} disabled={page <= 1 || list.isFetching}>
            Newer
          </Button>

          <span className="tabular-nums">
            Page {page} of {list.data.meta.totalPages}
          </span>

          <Button variant="outline" size="sm" onClick={() => setPage(page + 1)} disabled={page >= list.data.meta.totalPages || list.isFetching}>
            Older
          </Button>
        </div>
      ) : null}
    </div>
  )
}
