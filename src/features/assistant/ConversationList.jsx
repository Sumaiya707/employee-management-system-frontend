// The list of MY saved AI Assistant conversations, most recently used first,
// with a "New chat" button. The backend only ever returns the logged-in user's
// own conversations. Shown beside the chat on large screens and in a dialog
// on small screens.
import { MessageSquarePlusIcon } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ErrorState, LoadingRows } from '@/components/QueryState'
import { Button } from '@/components/ui/button'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useListConversationsQuery } from './assistantApi'

const PAGE_SIZE = 30

// activeId:   the conversation open on the page (highlighted), or undefined
// onNavigate: called after a choice, so the mobile dialog can close itself
export function ConversationList({ activeId, onNavigate }) {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const list = useListConversationsQuery({ page: page, limit: PAGE_SIZE })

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
            <ul className="flex flex-col gap-0.5">
              {list.data.items.map((conversation) => {
                const isActive = conversation.id === activeId
                return (
                  <li key={conversation.id}>
                    <Link
                      to={'/assistant/' + conversation.id}
                      onClick={onNavigate}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'block rounded-md px-2.5 py-1.5 text-[13px] transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                        isActive ? 'bg-accent-soft text-accent-soft-foreground' : 'text-foreground',
                      )}
                    >
                      <span className={cn('block truncate', isActive ? 'font-medium' : '')}>{conversation.title}</span>
                      <span className="block text-[11px] text-muted-foreground">{formatDateTime(conversation.updatedAt)}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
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
