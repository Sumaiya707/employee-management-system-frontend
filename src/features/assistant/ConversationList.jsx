// Main purpose: Lists the user's AI Assistant conversations with paging.
// The list of MY saved AI Assistant conversations, with a "New chat" button.
// Pinned conversations come first (under "Pinned"), then the others, most
// recently used first (under "Recent"). Every conversation has a three-dot
// menu: Pin / Unpin, Rename, Delete (ConversationMenu.jsx).
// The backend only ever returns the logged-in user's own conversations.
// Shown beside the chat on large screens and in a dialog on small screens.
import { MessageSquarePlusIcon } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ErrorState, LoadingRows } from '@/components/QueryState'
import { Button } from '@/components/ui/button'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useListConversationsQuery } from './assistantApi'
import { ConversationMenu } from './ConversationMenu'

// Number of conversations loaded on each page.
const PAGE_SIZE = 30

// One conversation in the list: its link, and its three-dot menu on the right.
// With a mouse the menu button appears when the row is hovered or focused (and
// always for the open chat); on touch screens it is always visible.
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
        <span className={cn('block truncate', isActive ? 'font-medium' : '')}>{conversation.title}</span>
        <span className="block text-[11px] text-muted-foreground">{formatDateTime(conversation.updatedAt)}</span>
      </Link>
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

function SectionLabel({ children }) {
  return <p className="px-2.5 pt-2 pb-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{children}</p>
}

// activeId:   the conversation open on the page (highlighted), or undefined
// onNavigate: called after a choice, so the mobile dialog can close itself
// Main list component with loading, error, empty and paged states.
export function ConversationList({ activeId, onNavigate }) {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const list = useListConversationsQuery({ page: page, limit: PAGE_SIZE })

  // After deleting the only conversation on a later page, show the page before it.
  function afterDelete() {
    if (list.data && list.data.items.length === 1 && page > 1) {
      setPage(page - 1)
    }
  }

  // Split this page into pinned and other conversations (the backend lists pinned first).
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

  function startNewChat() {
    navigate('/assistant')
    if (onNavigate) {
      onNavigate()
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="p-3">
        <Button variant="outline" size="sm" className="w-full justify-start" onClick={startNewChat}>
          <MessageSquarePlusIcon aria-hidden="true" />
          New chat
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {list.isLoading ? <LoadingRows rows={4} className="px-1" /> : null}
        {list.isError ? <ErrorState error={list.error} onRetry={list.refetch} /> : null}

        {list.data && list.data.items.length === 0 ? (
          <p className="px-2 py-6 text-center text-[13px] text-muted-foreground">No conversations yet. Ask your first question to start one.</p>
        ) : null}

        {list.data && list.data.items.length > 0 ? (
          <nav aria-label="Your conversations">
            {/* The labels are shown only when at least one conversation is pinned. */}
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

      {/* Older conversations, PAGE_SIZE at a time (there is no limit on how many a user keeps). */}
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
