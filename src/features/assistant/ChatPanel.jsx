// One AI Assistant conversation: the messages, the question box, rename and delete.
//
// conversationId = null  -> a new chat: the first question creates it, then the
//                           page moves to /assistant/<new id>.
// conversationId = "..." -> an existing chat of the logged-in user (the backend
//                           answers 404 for anyone else's).
//
// AssistantPage gives this component a new "key" for every conversation, so all
// the state below starts fresh when another conversation is opened.
//
// Messages are shown as plain text (never as HTML), so an answer can never
// add code or links to the page.
import { EllipsisVerticalIcon, HistoryIcon, Loader2Icon, PencilIcon, Trash2Icon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ErrorState, LoadingRows } from '@/components/QueryState'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { normalizeError } from '@/lib/apiError'
import {
  assistantErrorMessage,
  useAskAssistantMutation,
  useDeleteConversationMutation,
  useGetAssistantUsageQuery,
  useGetConversationQuery,
  useLazyGetConversationQuery,
  useRenameConversationMutation,
} from './assistantApi'
import { AnswerBubble, EmptyChat, QuestionBubble, ThinkingBubble } from './ChatMessages'
import { ChatComposer } from './ChatComposer'
import { RenameDialog } from './RenameDialog'

// onShowChats: opens the list of conversations (smaller screens)
export function ChatPanel({ conversationId, onShowChats }) {
  const navigate = useNavigate()
  const usage = useGetAssistantUsageQuery()
  // The newest exchanges, loaded fresh every time this chat is opened.
  const opened = useGetConversationQuery({ id: conversationId }, { skip: !conversationId, refetchOnMountOrArgChange: true })
  const [loadEarlierPage, earlierRequest] = useLazyGetConversationQuery()
  const [askAssistant, askRequest] = useAskAssistantMutation()
  const [renameConversation, renameRequest] = useRenameConversationMutation()
  const [deleteConversation, deleteRequest] = useDeleteConversationMutation()

  // Older exchanges loaded with "Load earlier messages", and whether there are more.
  const [earlier, setEarlier] = useState([])
  const [earlierHasMore, setEarlierHasMore] = useState(null)
  // Exchanges asked while this chat is open (added below the loaded ones).
  const [added, setAdded] = useState([])
  // The question box, the question waiting for its answer, and the last error.
  const [text, setText] = useState('')
  const [pendingQuestion, setPendingQuestion] = useState(null)
  const [askError, setAskError] = useState(null)
  // A new title after renaming (null = the loaded title).
  const [renamedTitle, setRenamedTitle] = useState(null)
  const [renameOpen, setRenameOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const messagesRef = useRef(null)

  let loadedExchanges = []
  let hasMore = false
  let title = 'New chat'
  if (opened.data) {
    loadedExchanges = opened.data.exchanges
    hasMore = opened.data.hasMore
    title = opened.data.conversation.title
  }
  if (earlierHasMore !== null) {
    hasMore = earlierHasMore
  }
  if (renamedTitle) {
    title = renamedTitle
  }
  const exchanges = [...earlier, ...loadedExchanges, ...added]

  // Scroll to the newest message when the chat loads, a question is sent or answered.
  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight
    }
  }, [opened.data, added.length, pendingQuestion])

  const isAsking = askRequest.isLoading

  async function send(question) {
    const message = question.trim()
    if (!message || isAsking) {
      return
    }
    setAskError(null)
    setPendingQuestion(message)
    try {
      const result = await askAssistant({ conversationId: conversationId, message: message }).unwrap()
      setText('')
      setPendingQuestion(null)
      if (!conversationId) {
        // The new chat now exists: open it (this panel starts again for it).
        navigate('/assistant/' + result.conversation.id)
        return
      }
      setAdded((previous) => [...previous, result.exchange])
    } catch (error) {
      // Nothing was saved: the question stays in the box for "Try again".
      setPendingQuestion(null)
      setAskError({ message: assistantErrorMessage(error), question: message })
    }
  }

  async function loadEarlier() {
    try {
      const data = await loadEarlierPage({ id: conversationId, before: exchanges[0].id }).unwrap()
      setEarlier((previous) => [...data.exchanges, ...previous])
      setEarlierHasMore(data.hasMore)
    } catch (error) {
      toast.error('Earlier messages could not be loaded', { description: normalizeError(error).message })
    }
  }

  async function saveTitle(newTitle) {
    try {
      const conversation = await renameConversation({ id: conversationId, title: newTitle }).unwrap()
      setRenamedTitle(conversation.title)
      setRenameOpen(false)
      toast.success('Conversation renamed')
    } catch (error) {
      toast.error('Conversation not renamed', { description: normalizeError(error).message })
    }
  }

  async function confirmDelete() {
    try {
      await deleteConversation(conversationId).unwrap()
      setDeleteOpen(false)
      toast.success('Conversation deleted')
      navigate('/assistant')
    } catch (error) {
      toast.error('Conversation not deleted', { description: normalizeError(error).message })
    }
  }

  const isEmptyNewChat = !conversationId && !pendingQuestion

  return (
    <section aria-label="Chat" className="flex h-full min-w-0 flex-col bg-card">
      {/* Conversation title, and its actions in a three-dot menu */}
      <div className="flex shrink-0 items-center gap-2 border-b px-4 py-2.5 sm:px-6">
        <Button variant="ghost" size="icon-sm" className="-ml-2 xl:hidden" onClick={onShowChats} aria-label="Show conversations">
          <HistoryIcon aria-hidden="true" />
        </Button>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold">{title}</h2>
          <p className="truncate text-xs text-muted-foreground">Uses only what you are allowed to see. It never changes anything.</p>
        </div>
        {conversationId && opened.data ? (
          // modal={false}: the menu must not block the dialog it opens.
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Conversation actions">
                <EllipsisVerticalIcon aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onSelect={() => setRenameOpen(true)}>
                <PencilIcon aria-hidden="true" />
                Rename
              </DropdownMenuItem>
              <DropdownMenuItem destructive onSelect={() => setDeleteOpen(true)}>
                <Trash2Icon aria-hidden="true" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>

      {/* Messages: the only part that scrolls */}
      <div ref={messagesRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6" aria-live="polite">
        {conversationId && opened.isLoading ? <LoadingRows rows={4} className="mx-auto max-w-3xl" /> : null}
        {conversationId && opened.isError ? <ErrorState error={opened.error} onRetry={opened.refetch} /> : null}
        {isEmptyNewChat ? <EmptyChat onChoose={setText} /> : null}

        <div className="mx-auto flex max-w-3xl flex-col gap-8">
          {hasMore ? (
            <div className="text-center">
              <Button variant="outline" size="sm" onClick={loadEarlier} disabled={earlierRequest.isFetching}>
                {earlierRequest.isFetching ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
                Load earlier messages
              </Button>
            </div>
          ) : null}

          {conversationId && exchanges.length > 0 ? (
            <p className="text-center text-xs text-muted-foreground">
              Answers show PeopleDesk information as it was when they were written. Ask again for current information.
            </p>
          ) : null}

          {exchanges.map((exchange) => (
            <div key={exchange.id} className="flex flex-col gap-5">
              <QuestionBubble text={exchange.question} />
              <AnswerBubble exchange={exchange} />
            </div>
          ))}

          {pendingQuestion ? (
            <div className="flex flex-col gap-5">
              <QuestionBubble text={pendingQuestion} />
              <ThinkingBubble />
            </div>
          ) : null}
        </div>
      </div>

      <ChatComposer text={text} onTextChange={setText} onSend={send} isAsking={isAsking} usage={usage.data} askError={askError} />

      {conversationId && opened.data ? (
        <>
          <RenameDialog
            key={renameOpen ? 'open' : 'closed'}
            open={renameOpen}
            onOpenChange={setRenameOpen}
            currentTitle={title}
            onSave={saveTitle}
            isSaving={renameRequest.isLoading}
          />
          <ConfirmDialog
            open={deleteOpen}
            onOpenChange={setDeleteOpen}
            title="Delete this conversation?"
            description="The conversation and all its messages are deleted permanently. This does not give back any questions used today."
            confirmText="Delete"
            destructive
            isWorking={deleteRequest.isLoading}
            onConfirm={confirmDelete}
          />
        </>
      ) : null}
    </section>
  )
}
