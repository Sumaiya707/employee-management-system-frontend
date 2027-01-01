
// এই file AI Assistant-এর question input area manage করে।
// User এখানে question লিখে send করতে পারে।
// Daily question limit, error message এবং Try again option-ও এখানে দেখায়।

import { ArrowUpIcon, Loader2Icon, RotateCwIcon } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/input'

// ********** QUESTION LIMIT **********

// Backend-এর question limit-এর সাথে একই রাখা হয়েছে।
const QUESTION_MAX_LENGTH = 2000

// ********** CHAT COMPOSER **********

// Question input, send button, usage এবং error message দেখায়।
export function ChatComposer({ text, onTextChange, onSend, isAsking, usage, askError }) {

  // ********** SEND CONDITION **********

  // AI Assistant setup করা আছে কি না।
  const isConfigured = !usage || usage.isConfigured

  // আজকের question limit শেষ হয়েছে কি না।
  const noQuestionsLeft = Boolean(usage && usage.remaining === 0)

  // সব condition ঠিক থাকলেই question send করা যাবে।
  const canSend =
    isConfigured &&
    !noQuestionsLeft &&
    !isAsking &&
    text.trim().length > 0

  // ********** FORM SUBMIT **********

  // Send button বা Enter চাপলে question পাঠায়।
  function submit(event) {
    event.preventDefault()

    if (canSend) {
      onSend(text)
    }
  }

  // ********** KEYBOARD CONTROL **********

  // Enter চাপলে question send হয়।
  // Shift + Enter চাপলে নতুন line তৈরি হয়।
  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      submit(event)
    }
  }

  // ********** CHAT COMPOSER UI **********

  return (
    <div className="shrink-0 px-4 pb-3 sm:px-6">
      <div className="mx-auto max-w-3xl">

        {/* ********** AI SETUP WARNING ********** */}

        {/* AI Assistant setup না থাকলে warning দেখায়। */}
        {!isConfigured ? (
          <Alert variant="warning" className="mb-3">
            The AI Assistant is not set up yet. Please contact the administrator.
          </Alert>
        ) : null}

        {/* ********** DAILY QUESTION LIMIT ********** */}

        {/* আজকের question limit শেষ হলে warning দেখায়। */}
        {noQuestionsLeft && isConfigured ? (
          <Alert variant="warning" className="mb-3">
            You have used all {usage.dailyLimit} questions for today. You can ask again after midnight (Bangladesh time). Your conversations stay available.
          </Alert>
        ) : null}

        {/* ********** QUESTION ERROR ********** */}

        {/* Question পাঠাতে error হলে message এবং Try again button দেখায়। */}
        {askError ? (
          <Alert variant="danger" className="mb-3 items-center">
            <span className="flex-1">{askError.message}</span>

            <Button
              variant="outline"
              size="sm"
              onClick={() => onSend(askError.question)}
              disabled={isAsking || !isConfigured}
            >
              <RotateCwIcon aria-hidden="true" />
              Try again
            </Button>
          </Alert>
        ) : null}

        {/* ********** QUESTION INPUT FORM ********** */}

        <form
          onSubmit={submit}
          className="flex items-end gap-2 rounded-xl border border-input bg-card p-2 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25"
        >
          <label htmlFor="assistant-question" className="sr-only">
            Your question
          </label>

          {/* Question লেখার Textarea। Text বাড়লে box-ও বড় হয়। */}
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

          {/* Question send করে। Request চললে loading icon দেখায়। */}
          <Button
            type="submit"
            variant="accent"
            size="icon"
            disabled={!canSend}
            aria-label="Send question"
          >
            {isAsking ? (
              <Loader2Icon className="animate-spin" aria-hidden="true" />
            ) : (
              <ArrowUpIcon aria-hidden="true" />
            )}
          </Button>
        </form>

        {/* ********** USAGE AND CHARACTER COUNT ********** */}

        <div className="mt-1.5 flex justify-between gap-3 px-1 text-[11px] text-muted-foreground">

          {/* Keyboard shortcut-এর instruction দেখায়। */}
          <span className="hidden sm:inline">
            Enter to send, Shift + Enter for a new line
          </span>

          {/* আজকের remaining questions এবং character count দেখায়। */}
          <span className="tabular-nums">
            {usage && usage.isConfigured
              ? usage.remaining + ' of ' + usage.dailyLimit + ' questions left today · '
              : ''}
            {text.length} / {QUESTION_MAX_LENGTH}
          </span>
        </div>
      </div>
    </div>
  )
}
