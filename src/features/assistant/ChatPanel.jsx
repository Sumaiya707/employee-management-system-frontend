// Main purpose: Runs one AI Assistant chat, including sending and history.
// One AI Assistant conversation: the messages, the question box, and the
// conversation's three-dot menu (pin, rename, delete: see ConversationMenu.jsx).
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
import { HistoryIcon, Loader2Icon, PinIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { ErrorState, LoadingRows } from '@/components/QueryState'
import { Button } from '@/components/ui/button'
import { normalizeError } from '@/lib/apiError'
import {
  assistantErrorMessage,
  useAskAssistantMutation,
  useGetAssistantUsageQuery,
  useGetConversationQuery,
  useLazyGetConversationQuery,
} from './assistantApi'
import { AnswerBubble, EmptyChat, QuestionBubble, ThinkingBubble } from './ChatMessages'
import { ChatComposer } from './ChatComposer'
import { ConversationMenu } from './ConversationMenu'

// onShowChats: opens the list of conversations (smaller screens)
// Main chat component that loads, sends and scrolls messages.
export function ChatPanel({ conversationId, onShowChats }) {
  const navigate = useNavigate()
  const usage = useGetAssistantUsageQuery()
  // The newest exchanges, loaded fresh every time this chat is opened.
  const opened = useGetConversationQuery({ id: conversationId }, { skip: !conversationId, refetchOnMountOrArgChange: true })
  const [loadEarlierPage, earlierRequest] = useLazyGetConversationQuery()
  const [askAssistant, askRequest] = useAskAssistantMutation()

  // Older exchanges loaded with "Load earlier messages", and whether there are more.
  const [earlier, setEarlier] = useState([])
  const [earlierHasMore, setEarlierHasMore] = useState(null)
  // Exchanges asked while this chat is open (added below the loaded ones).
  const [added, setAdded] = useState([])
  // The question box, the question waiting for its answer, and the last error.
  const [text, setText] = useState('')
  const [pendingQuestion, setPendingQuestion] = useState(null)
  const [askError, setAskError] = useState(null)

  const messagesRef = useRef(null)

  let loadedExchanges = []
  let hasMore = false
  let title = 'New chat'
  let isPinned = false
  if (opened.data) {
    loadedExchanges = opened.data.exchanges
    hasMore = opened.data.hasMore
    // Kept up to date after a rename or pin (updateOpenChat in assistantApi.js).
    title = opened.data.conversation.title
    isPinned = opened.data.conversation.pinned
  }
  if (earlierHasMore !== null) {
    hasMore = earlierHasMore
  }
  const exchanges = [...earlier, ...loadedExchanges, ...added]

  // Scroll to the newest message when the chat loads, a question is sent or answered.
  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight
    }
  }, [opened.data, added.length, pendingQuestion])

  const isAsking = askRequest.isLoading

  // Send a question, then open a new chat or append the answer.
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

  const isEmptyNewChat = !conversationId && !pendingQuestion

  return (
    <section aria-label="Chat" className="flex h-full min-w-0 flex-col bg-card">
      {/* Conversation title, and its actions in a three-dot menu */}
      <div className="flex shrink-0 items-center gap-2 border-b px-4 py-2.5 sm:px-6">
        <Button variant="ghost" size="icon-sm" className="-ml-2 xl:hidden" onClick={onShowChats} aria-label="Show conversations">
          <HistoryIcon aria-hidden="true" />
        </Button>
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold">
            {isPinned ? <PinIcon className="size-3.5 shrink-0 text-muted-foreground" aria-label="Pinned" /> : null}
            <span className="truncate">{title}</span>
          </h2>
          <p className="truncate text-xs text-muted-foreground">Uses only what you are allowed to see. It never changes anything.</p>
        </div>
        {conversationId && opened.data ? <ConversationMenu conversation={opened.data.conversation} isActive /> : null}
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
    </section>
  )
}
