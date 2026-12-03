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
import { BotIcon, HistoryIcon, Loader2Icon, PencilIcon, RotateCwIcon, SendHorizontalIcon, Trash2Icon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ErrorState, LoadingRows } from '@/components/QueryState'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { useSession } from '@/features/auth/useSession'
import { normalizeError } from '@/lib/apiError'
import { formatDateTime } from '@/lib/format'
import {
  assistantErrorMessage,
  useAskAssistantMutation,
  useDeleteConversationMutation,
  useGetAssistantUsageQuery,
  useGetConversationQuery,
  useLazyGetConversationQuery,
  useRenameConversationMutation,
} from './assistantApi'

// The same limits as the backend (models/AiMessage.js, models/AiConversation.js).
const QUESTION_MAX_LENGTH = 2000
const TITLE_MAX_LENGTH = 100

// Example questions for an empty chat. They only fill the question box; the
// answers always come from the assistant and the user's real PeopleDesk data.
const EXAMPLES = [
  'How many leave days do I have left this year?',
  'What are my upcoming holidays?',
  'How can I improve my attendance?',
  'How do I request leave in PeopleDesk?',
]
const ORGANISATION_EXAMPLES = ['How many active employees do we have?', 'Show me the pending leave requests.', 'Give me an overview of attendance today.']

// ---------- message bubbles ----------

function QuestionBubble({ text }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] rounded-lg bg-primary px-3.5 py-2.5 text-sm break-words whitespace-pre-wrap text-primary-foreground">{text}</div>
    </div>
  )
}

function AssistantAvatar() {
  return (
    <div aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent-soft-foreground">
      <BotIcon className="size-4" />
    </div>
  )
}

function AnswerBubble({ exchange }) {
  return (
    <div className="flex gap-3">
      <AssistantAvatar />
      <div className="min-w-0 max-w-[85%]">
        {exchange.isHistorical ? (
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <Badge variant="warning">
              <HistoryIcon className="size-3" aria-hidden="true" />
              Historical answer
            </Badge>
            <span className="text-xs text-muted-foreground">Your access to the information used here has changed since it was written.</span>
          </div>
        ) : null}
        <div className="rounded-lg border bg-card px-3.5 py-2.5 text-sm break-words whitespace-pre-wrap text-card-foreground">{exchange.answer}</div>
        <p className="mt-1 text-xs text-muted-foreground">Answered on {formatDateTime(exchange.createdAt)}</p>
      </div>
    </div>
  )
}

function ThinkingBubble() {
  return (
    <div className="flex gap-3" role="status">
      <AssistantAvatar />
      <div className="flex items-center gap-2 rounded-lg border bg-card px-3.5 py-2.5 text-sm text-muted-foreground">
        <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
        Thinking…
      </div>
    </div>
  )
}

// ---------- rename dialog ----------

function RenameDialog({ open, onOpenChange, currentTitle, onSave, isSaving }) {
  const [title, setTitle] = useState(currentTitle)
  const trimmed = title.trim()

  function submit(event) {
    event.preventDefault()
    if (trimmed.length > 0 && trimmed.length <= TITLE_MAX_LENGTH) {
      onSave(trimmed)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !isSaving && onOpenChange(next)}>
      <DialogContent className="max-w-md">
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>Rename conversation</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <label htmlFor="conversation-title" className="mb-1.5 block text-sm font-medium">
              Title
            </label>
            <Input id="conversation-title" value={title} maxLength={TITLE_MAX_LENGTH} onChange={(event) => setTitle(event.target.value)} autoFocus />
            {trimmed.length === 0 ? <p className="mt-1.5 text-xs text-danger">Title is required.</p> : null}
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving || trimmed.length === 0}>
              {isSaving ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ---------- the chat ----------

export function ChatPanel({ conversationId }) {
  const navigate = useNavigate()
  const { can } = useSession()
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

  const isConfigured = !usage.data || usage.data.isConfigured
  const noQuestionsLeft = Boolean(usage.data && usage.data.remaining === 0)
  const isAsking = askRequest.isLoading
  const canSend = isConfigured && !noQuestionsLeft && !isAsking && text.trim().length > 0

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

  function handleKeyDown(event) {
    // Enter sends; Shift + Enter starts a new line.
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      if (canSend) {
        send(text)
      }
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

  const examples = can('employees:view') ? [...ORGANISATION_EXAMPLES, ...EXAMPLES.slice(0, 2)] : EXAMPLES
  const isEmptyNewChat = !conversationId && !pendingQuestion

  return (
    <Card className="flex h-[calc(100svh-13rem)] min-h-[26rem] flex-col overflow-hidden lg:h-[calc(100svh-14rem)]">
      {/* Header: title and actions */}
      <div className="flex items-center gap-2 border-b px-4 py-3">
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</h2>
        {conversationId && opened.data ? (
          <>
            <Button variant="ghost" size="sm" onClick={() => setRenameOpen(true)}>
              <PencilIcon aria-hidden="true" />
              <span className="hidden sm:inline">Rename</span>
              <span className="sr-only sm:hidden">Rename conversation</span>
            </Button>
            <Button variant="ghost" size="sm" className="text-danger hover:text-danger" onClick={() => setDeleteOpen(true)}>
              <Trash2Icon aria-hidden="true" />
              <span className="hidden sm:inline">Delete</span>
              <span className="sr-only sm:hidden">Delete conversation</span>
            </Button>
          </>
        ) : null}
      </div>

      {/* Messages */}
      <div ref={messagesRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-5" aria-live="polite">
        {conversationId && opened.isLoading ? <LoadingRows rows={4} /> : null}
        {conversationId && opened.isError ? <ErrorState error={opened.error} onRetry={opened.refetch} /> : null}

        {isEmptyNewChat ? (
          <div className="mx-auto max-w-xl py-6 text-center">
            <div className="mx-auto mb-3 flex size-10 items-center justify-center rounded-lg bg-accent-soft text-accent-soft-foreground">
              <BotIcon className="size-5" aria-hidden="true" />
            </div>
            <h3 className="text-base font-semibold">How can I help you today?</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              I answer from your PeopleDesk information, only what you are allowed to see. I can explain and suggest, but I never change anything.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {examples.map((example) => (
                <Button key={example} variant="outline" size="sm" className="h-auto py-1.5 whitespace-normal" onClick={() => setText(example)}>
                  {example}
                </Button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="flex flex-col gap-5">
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
            <div key={exchange.id} className="flex flex-col gap-3">
              <QuestionBubble text={exchange.question} />
              <AnswerBubble exchange={exchange} />
            </div>
          ))}

          {pendingQuestion ? (
            <div className="flex flex-col gap-3">
              <QuestionBubble text={pendingQuestion} />
              <ThinkingBubble />
            </div>
          ) : null}
        </div>
      </div>

      {/* Question box */}
      <div className="border-t bg-muted/30 px-4 py-3">
        {!isConfigured ? (
          <Alert variant="warning" className="mb-3">
            The AI Assistant is not set up yet. Please contact the administrator.
          </Alert>
        ) : null}
        {noQuestionsLeft && isConfigured ? (
          <Alert variant="warning" className="mb-3">
            You have used all {usage.data.dailyLimit} questions for today. You can ask again after midnight (Bangladesh time). Your conversations stay available.
          </Alert>
        ) : null}
        {askError ? (
          <Alert variant="danger" className="mb-3 items-center">
            <span className="flex-1">{askError.message}</span>
            <Button variant="outline" size="sm" onClick={() => send(askError.question)} disabled={isAsking || !isConfigured}>
              <RotateCwIcon aria-hidden="true" />
              Try again
            </Button>
          </Alert>
        ) : null}

        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            if (canSend) {
              send(text)
            }
          }}
        >
          <label htmlFor="assistant-question" className="sr-only">
            Your question
          </label>
          <Textarea
            id="assistant-question"
            rows={2}
            value={text}
            maxLength={QUESTION_MAX_LENGTH}
            placeholder="Ask about your leave, attendance, holidays or PeopleDesk…"
            className="max-h-40 min-h-11 flex-1 resize-none"
            onChange={(event) => setText(event.target.value)}
            onKeyDown={handleKeyDown}
            disabled={!isConfigured || noQuestionsLeft || isAsking}
          />
          <Button type="submit" variant="accent" size="icon" disabled={!canSend} aria-label="Send question">
            {isAsking ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <SendHorizontalIcon aria-hidden="true" />}
          </Button>
        </form>
        <div className="mt-1.5 flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
          <span>Enter to send, Shift + Enter for a new line.</span>
          <span className="tabular-nums">
            {usage.data && usage.data.isConfigured ? usage.data.remaining + ' of ' + usage.data.dailyLimit + ' questions left today · ' : ''}
            {text.length} / {QUESTION_MAX_LENGTH}
          </span>
        </div>
      </div>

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
    </Card>
  )
}
