
// এই file AI Assistant-এর main chat functionality manage করে।
// এখানে user question পাঠায়, AI answer দেখায় এবং পুরোনো messages load করে।
// Conversation-এর title, Pin/Rename/Delete menu-ও এখানে দেখানো হয়।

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

export function ChatPanel({ conversationId, onShowChats }) {
  const navigate = useNavigate()

  // ********** API DATA এবং REQUESTS **********

  // User-এর AI Assistant usage information নিয়ে আসে।
  const usage = useGetAssistantUsageQuery()

  // Existing conversation-এর latest messages load করে।
  // নতুন chat হলে এই request skip করে।
  const opened = useGetConversationQuery(
    { id: conversationId },
    { skip: !conversationId, refetchOnMountOrArgChange: true }
  )

  // আগের messages প্রয়োজন হলে পরে load করার API।
  const [loadEarlierPage, earlierRequest] = useLazyGetConversationQuery()

  // User-এর question AI Assistant-কে পাঠানোর API*************।
  const [askAssistant, askRequest] = useAskAssistantMutation()

  // ********** LOCAL STATE **********

  // আগে load করা পুরোনো messages এবং আরও আছে কি না, সেটা রাখে।
  const [earlier, setEarlier] = useState([])
  const [earlierHasMore, setEarlierHasMore] = useState(null)

  // এই chat open থাকা অবস্থায় নতুন question-answer exchange রাখে।
  const [added, setAdded] = useState([])

  // Question input, answer-এর জন্য অপেক্ষা করা question এবং error রাখে।
  const [text, setText] = useState('')
  const [pendingQuestion, setPendingQuestion] = useState(null)
  const [askError, setAskError] = useState(null)

  // Messages container-এর reference, auto-scroll করার জন্য।
  const messagesRef = useRef(null)

  // ********** CONVERSATION DATA **********

  // Backend থেকে পাওয়া conversation information এখানে রাখা হয়।
  let loadedExchanges = []
  let hasMore = false
  let title = 'New chat'
  let isPinned = false

  if (opened.data) {
    loadedExchanges = opened.data.exchanges
    hasMore = opened.data.hasMore

    // Conversation-এর title এবং pin status update করে।
    title = opened.data.conversation.title
    isPinned = opened.data.conversation.pinned
  }

  // আগের messages load করার পর hasMore status update করে।
  if (earlierHasMore !== null) {
    hasMore = earlierHasMore
  }

  // Old messages, latest messages এবং নতুন exchanges একসাথে রাখে।
  const exchanges = [...earlier, ...loadedExchanges, ...added]

  // ********** AUTO SCROLL **********

  // Chat load হলে বা নতুন message এলে latest message-এ scroll করে।
  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight
    }
  }, [opened.data, added.length, pendingQuestion])

  // AI question-এর answer এখনো তৈরি হচ্ছে কি না।
  const isAsking = askRequest.isLoading

  // ********** SEND QUESTION **********

  // User-এর question AI Assistant-কে পাঠায়।
  async function send(question) {
    const message = question.trim()

    // Empty question বা আগের question processing হলে নতুন request পাঠায় না।
    if (!message || isAsking) {
      return
    }

    setAskError(null)
    setPendingQuestion(message)

    try {
      // Backend-এ question পাঠিয়ে AI response নেয়।
      const result = await askAssistant({
        conversationId: conversationId,
        message: message,
      }).unwrap()

      setText('')
      setPendingQuestion(null)

      // নতুন chat হলে backend conversation তৈরি করে।
      // নতুন conversation ID দিয়ে সেই chat open করে।
      if (!conversationId) {
        navigate('/assistant/' + result.conversation.id)
        return
      }

      // Existing chat হলে নতুন question-answer exchange list-এ যোগ করে।
      setAdded((previous) => [...previous, result.exchange])
    } catch (error) {
      // Error হলে question input-এ থাকে, যাতে আবার try করা যায়।
      setPendingQuestion(null)
      setAskError({
        message: assistantErrorMessage(error),
        question: message,
      })
    }
  }

  // ********** LOAD EARLIER MESSAGES **********

  // Load earlier messages button click করলে পুরোনো messages নিয়ে আসে।
  async function loadEarlier() {
    try {
      const data = await loadEarlierPage({
        id: conversationId,
        before: exchanges[0].id,
      }).unwrap()

      // নতুন পাওয়া পুরোনো messages list-এর শুরুতে যোগ করে।
      setEarlier((previous) => [...data.exchanges, ...previous])
      setEarlierHasMore(data.hasMore)
    } catch (error) {
      toast.error('Earlier messages could not be loaded', {
        description: normalizeError(error).message,
      })
    }
  }

  // ********** EMPTY CHAT CHECK **********

  // নতুন chat এবং এখনো কোনো question না থাকলে EmptyChat দেখায়।
  const isEmptyNewChat = !conversationId && !pendingQuestion

  // ********** CHAT UI **********

  return (
    <section aria-label="Chat" className="flex h-full min-w-0 flex-col bg-card">

      {/* ********** CHAT HEADER ********** */}
      {/* Title, pin status এবং conversation menu দেখায়। */}
      <div className="flex shrink-0 items-center gap-2 border-b px-4 py-2.5 sm:px-6">

        {/* ছোট screen-এ conversation list open করে। */}
        <Button
          variant="ghost"
          size="icon-sm"
          className="-ml-2 xl:hidden"
          onClick={onShowChats}
          aria-label="Show conversations"
        >
          <HistoryIcon aria-hidden="true" />
        </Button>

        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold">
            {isPinned ? (
              <PinIcon
                className="size-3.5 shrink-0 text-muted-foreground"
                aria-label="Pinned"
              />
            ) : null}
            <span className="truncate">{title}</span>
          </h2>
          <p className="truncate text-xs text-muted-foreground">
            Uses only what you are allowed to see. It never changes anything.
          </p>
        </div>

        {/* Existing conversation হলে Pin/Rename/Delete menu দেখায়*****************। */}
        {conversationId && opened.data ? (
          <ConversationMenu
            conversation={opened.data.conversation}
            isActive
          />
        ) : null}
      </div>

      {/* ********** CHAT MESSAGES AREA ******************** */}
      {/* শুধু এই অংশে scroll হয়। */}
      <div
        ref={messagesRef}
        className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6"
        aria-live="polite"
      >

        {/* Existing conversation load হওয়ার সময় loading দেখায়। */}
        {conversationId && opened.isLoading ? (
          <LoadingRows rows={4} className="mx-auto max-w-3xl" />
        ) : null}

        {/* Conversation load করতে error হলে retry option দেখায়। */}
        {conversationId && opened.isError ? (
          <ErrorState error={opened.error} onRetry={opened.refetch} />
        ) : null}

        {/* নতুন chat হলে example prompts দেখায়****************। */}
        {isEmptyNewChat ? <EmptyChat onChoose={setText} /> : null}

        <div className="mx-auto flex max-w-3xl flex-col gap-8">

          {/* আরও পুরোনো messages থাকলে load করার button দেখায়। */}
          {hasMore ? (
            <div className="text-center">
              <Button
                variant="outline"
                size="sm"
                onClick={loadEarlier}
                disabled={earlierRequest.isFetching}
              >
                {earlierRequest.isFetching ? (
                  <Loader2Icon className="animate-spin" aria-hidden="true" />
                ) : null}
                Load earlier messages
              </Button>
            </div>
          ) : null}

          {/* পুরোনো answer দেখার সময় data-এর সময় সম্পর্কে notice দেখায়। */}
          {conversationId && exchanges.length > 0 ? (
            <p className="text-center text-xs text-muted-foreground">
              Answers show PeopleDesk information as it was when they were written. Ask again for current information.
            </p>
          ) : null}

          {/* ********** DISPLAY CONVERSATION EXCHANGES ********** */}

          {/* প্রতিটি exchange-এর question এবং AI answer দেখায়। */}
          {exchanges.map((exchange) => (
            <div key={exchange.id} className="flex flex-col gap-5">
              <QuestionBubble text={exchange.question} />
              <AnswerBubble exchange={exchange} />
            </div>
          ))}

          {/* Answer তৈরি হওয়ার সময় question এবং thinking indicator দেখায়*******************। */}
          {pendingQuestion ? (
            <div className="flex flex-col gap-5">
              <QuestionBubble text={pendingQuestion} />
              <ThinkingBubble />
            </div>
          ) : null}
        </div>
      </div>

      {/* ********** CHAT COMPOSER ********** */}

      {/* Question লেখা, send করা এবং usage/error information দেখায়। */}
      <ChatComposer
        text={text}
        onTextChange={setText}
        onSend={send}
        isAsking={isAsking}
        usage={usage.data}
        askError={askError}
      />
    </section>
  )
}
