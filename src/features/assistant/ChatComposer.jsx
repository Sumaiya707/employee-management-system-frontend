// Main purpose: Question input area for the AI Assistant chat.
// The question box at the bottom of the AI Assistant chat, with the messages
// about the daily limit and a failed question.
//   text, onTextChange  the typed question
//   onSend(question)    sends it
//   isAsking            true while waiting for the answer
//   usage               the daily usage from the backend (undefined while loading)
//   askError            { message, question } after a failed question, or null
import { ArrowUpIcon, Loader2Icon, RotateCwIcon } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/input'

// The same limit as the backend (models/AiMessage.js).
const QUESTION_MAX_LENGTH = 2000

// Main input component that shows limits, errors and the send button.
export function ChatComposer({ text, onTextChange, onSend, isAsking, usage, askError }) {
  // Sending is allowed only when setup, quota, loading and text are ready.
  const isConfigured = !usage || usage.isConfigured
  const noQuestionsLeft = Boolean(usage && usage.remaining === 0)
  const canSend = isConfigured && !noQuestionsLeft && !isAsking && text.trim().length > 0

  function submit(event) {
    event.preventDefault()
    if (canSend) {
      onSend(text)
    }
  }

  function handleKeyDown(event) {
    // Enter sends; Shift + Enter starts a new line.
    if (event.key === 'Enter' && !event.shiftKey) {
      submit(event)
    }
  }

  return (
    <div className="shrink-0 px-4 pb-3 sm:px-6">
      <div className="mx-auto max-w-3xl">
        {!isConfigured ? (
          <Alert variant="warning" className="mb-3">
            The AI Assistant is not set up yet. Please contact the administrator.
          </Alert>
        ) : null}
        {noQuestionsLeft && isConfigured ? (
          <Alert variant="warning" className="mb-3">
            You have used all {usage.dailyLimit} questions for today. You can ask again after midnight (Bangladesh time). Your conversations stay available.
          </Alert>
        ) : null}
        {askError ? (
          <Alert variant="danger" className="mb-3 items-center">
            <span className="flex-1">{askError.message}</span>
            <Button variant="outline" size="sm" onClick={() => onSend(askError.question)} disabled={isAsking || !isConfigured}>
              <RotateCwIcon aria-hidden="true" />
              Try again
            </Button>
          </Alert>
        ) : null}

        <form
          onSubmit={submit}
          className="flex items-end gap-2 rounded-xl border border-input bg-card p-2 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25"
        >
          <label htmlFor="assistant-question" className="sr-only">
            Your question
          </label>
          {/* field-sizing-content: the box grows with the text, up to max-h-40. */}
          <Textarea
            id="assistant-question"
            rows={1}
            value={text}
            maxLength={QUESTION_MAX_LENGTH}
            placeholder="Ask about your leave, attendance, holidays or PeopleDesk…"
            className="field-sizing-content max-h-40 min-h-9 flex-1 resize-none border-0 bg-transparent px-2 focus-visible:ring-0"
            onChange={(event) => onTextChange(event.target.value)}
            onKeyDown={handleKeyDown}
            disabled={!isConfigured || noQuestionsLeft || isAsking}
          />
          <Button type="submit" variant="accent" size="icon" disabled={!canSend} aria-label="Send question">
            {isAsking ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <ArrowUpIcon aria-hidden="true" />}
          </Button>
        </form>

        <div className="mt-1.5 flex justify-between gap-3 px-1 text-[11px] text-muted-foreground">
          <span className="hidden sm:inline">Enter to send, Shift + Enter for a new line</span>
          <span className="tabular-nums">
            {usage && usage.isConfigured ? usage.remaining + ' of ' + usage.dailyLimit + ' questions left today · ' : ''}
            {text.length} / {QUESTION_MAX_LENGTH}
          </span>
        </div>
      </div>
    </div>
  )
}
