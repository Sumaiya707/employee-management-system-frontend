
// এই file AI Assistant-এর chat messages এবং welcome screen দেখায়।
// User-এর question, AI answer, thinking indicator এবং example questions এখানে থাকে।
// Messages plain text হিসেবে দেখানো হয়, HTML হিসেবে নয়.

import { BotIcon, HistoryIcon, Loader2Icon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useSession } from '@/features/auth/useSession'
import { formatDateTime } from '@/lib/format'

// ********** EXAMPLE QUESTIONS **********

// নতুন chat-এর জন্য সাধারণ example questions।
const EXAMPLES = [
  'How many leave days do I have left this year?',
  'What are my upcoming holidays?',
  'How can I improve my attendance?',
  'How do I request leave in PeopleDesk?',
]

// যাদের employee information দেখার permission আছে,
// তাদের জন্য organisation-related example questions।
const ORGANISATION_EXAMPLES = [
  'How many active employees do we have?',
  'Show me the pending leave requests.',
  'Give me an overview of attendance today.',
]

// ********** USER QUESTION BUBBLE **********

// User-এর question ডান পাশে bubble হিসেবে দেখায়*************।
export function QuestionBubble({ text }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[80%] rounded-xl rounded-br-sm bg-accent px-4 py-2.5 text-sm leading-relaxed break-words whitespace-pre-wrap text-accent-foreground">
        {text}
      </div>
    </div>
  )
}

// ********** ASSISTANT AVATAR **********

// AI Assistant-এর ছোট Bot icon দেখায়*********************।
function AssistantAvatar() {
  return (
    <div
      aria-hidden="true"
      className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-soft-foreground"
    >
      <BotIcon className="size-4" />
    </div>
  )
}

// ********** AI ANSWER BUBBLE **********

// AI-এর answer, answer-এর time এবং historical warning দেখায়।
export function AnswerBubble({ exchange }) {
  return (
    <div className="flex gap-3">
      <AssistantAvatar />

      <div className="min-w-0 flex-1 pt-1">

        {/* আগের permission অনুযায়ী তৈরি answer হলে warning দেখায়। */}
        {exchange.isHistorical ? (
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant="warning">
              <HistoryIcon className="size-3" aria-hidden="true" />
              Historical answer
            </Badge>

            <span className="text-xs text-muted-foreground">
              Your access to the information used here has changed since it was written.
            </span>
          </div>
        ) : null}

        {/* AI-এর মূল answer দেখায়। */}
        <div className="text-sm leading-relaxed break-words whitespace-pre-wrap">
          {exchange.answer}
        </div>

        {/* Answer কখন দেওয়া হয়েছিল সেই date ও time দেখায়। */}
        <p className="mt-2 text-[11px] text-muted-foreground">
          Answered on {formatDateTime(exchange.createdAt)}
        </p>
      </div>
    </div>
  )
}

// ********** THINKING BUBBLE **********

// AI response-এর জন্য অপেক্ষা করার সময় loading indicator দেখায়।
export function ThinkingBubble() {
  return (
    <div className="flex gap-3" role="status">
      <AssistantAvatar />

      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
        Thinking…
      </div>
    </div>
  )
}

// ********** EMPTY CHAT / WELCOME SCREEN **********

// নতুন chat-এ কোনো message না থাকলে welcome screen দেখায়।
// Example click করলে question সরাসরি input box-এ চলে যায়।
export function EmptyChat({ onChoose }) {
  const { can } = useSession()

  // Default হিসেবে সাধারণ example questions দেখায়।
  let examples = EXAMPLES

  // Employee information দেখার permission থাকলে
  // organisation-related questions-ও দেখায়।
  if (can('employees:view')) {
    examples = [...ORGANISATION_EXAMPLES, ...EXAMPLES.slice(0, 2)]
  }

  return (
    <div className="mx-auto flex min-h-full max-w-xl flex-col items-center justify-center text-center">

      {/* Welcome screen-এর Bot icon। */}
      <div className="mb-4 flex size-11 items-center justify-center rounded-full bg-accent-soft text-accent-soft-foreground">
        <BotIcon className="size-5" aria-hidden="true" />
      </div>

      <h3 className="text-xl font-semibold tracking-tight">
        How can I help you today?
      </h3>

      <p className="mt-2 text-sm text-muted-foreground">
        I answer from your PeopleDesk information, only what you are allowed to see. I can explain and suggest, but I never change anything.
      </p>

      {/* Example question buttons দেখায়। */}
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {examples.map((example) => (
          <Button
            key={example}
            variant="outline"
            size="sm"
            className="h-auto py-1.5 whitespace-normal"
            onClick={() => onChoose(example)}
          >
            {example}
          </Button>
        ))}
      </div>
    </div>
  )
}
