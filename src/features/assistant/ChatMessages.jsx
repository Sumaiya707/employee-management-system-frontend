// Main purpose: Message bubbles and welcome view for the AI Assistant.
// The messages of the AI Assistant chat, and the welcome text of an empty chat.
// User questions: a petrol bubble on the right. Answers: plain text on the left.
// Messages are shown as plain text (never as HTML).
import { BotIcon, HistoryIcon, Loader2Icon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useSession } from '@/features/auth/useSession'
import { formatDateTime } from '@/lib/format'

// Example questions for an empty chat. They only fill the question box; the
// answers always come from the assistant and the user's real PeopleDesk data.
const EXAMPLES = [
  'How many leave days do I have left this year?',
  'What are my upcoming holidays?',
  'How can I improve my attendance?',
  'How do I request leave in PeopleDesk?',
]
const ORGANISATION_EXAMPLES = ['How many active employees do we have?', 'Show me the pending leave requests.', 'Give me an overview of attendance today.']

// Shows the user's question in a right-aligned bubble.
export function QuestionBubble({ text }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[80%] rounded-xl rounded-br-sm bg-accent px-4 py-2.5 text-sm leading-relaxed break-words whitespace-pre-wrap text-accent-foreground">
        {text}
      </div>
    </div>
  )
}

function AssistantAvatar() {
  return (
    <div aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-soft-foreground">
      <BotIcon className="size-4" />
    </div>
  )
}

// Shows one assistant answer with its time and history warning.
export function AnswerBubble({ exchange }) {
  return (
    <div className="flex gap-3">
      <AssistantAvatar />
      <div className="min-w-0 flex-1 pt-1">
        {exchange.isHistorical ? (
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant="warning">
              <HistoryIcon className="size-3" aria-hidden="true" />
              Historical answer
            </Badge>
            <span className="text-xs text-muted-foreground">Your access to the information used here has changed since it was written.</span>
          </div>
        ) : null}
        <div className="text-sm leading-relaxed break-words whitespace-pre-wrap">{exchange.answer}</div>
        <p className="mt-2 text-[11px] text-muted-foreground">Answered on {formatDateTime(exchange.createdAt)}</p>
      </div>
    </div>
  )
}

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

// A new chat without messages. onChoose(example) puts an example in the question box.
export function EmptyChat({ onChoose }) {
  const { can } = useSession()
  let examples = EXAMPLES
  if (can('employees:view')) {
    examples = [...ORGANISATION_EXAMPLES, ...EXAMPLES.slice(0, 2)]
  }

  return (
    <div className="mx-auto flex min-h-full max-w-xl flex-col items-center justify-center text-center">
      <div className="mb-4 flex size-11 items-center justify-center rounded-full bg-accent-soft text-accent-soft-foreground">
        <BotIcon className="size-5" aria-hidden="true" />
      </div>
      <h3 className="text-xl font-semibold tracking-tight">How can I help you today?</h3>
      <p className="mt-2 text-sm text-muted-foreground">
        I answer from your PeopleDesk information, only what you are allowed to see. I can explain and suggest, but I never change anything.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {examples.map((example) => (
          <Button key={example} variant="outline" size="sm" className="h-auto py-1.5 whitespace-normal" onClick={() => onChoose(example)}>
            {example}
          </Button>
        ))}
      </div>
    </div>
  )
}
