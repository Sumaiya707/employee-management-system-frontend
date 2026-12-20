// Send messages between employees and HR (text only, no files).
// Used on both detail pages:
//   viewer = 'employee' -> the employee's own report
//   viewer = 'hr'       -> HR's view; the reporter is shown by name or as "Anonymous"
// Messages store only who wrote them ("reporter" or "hr"), never an account.
import { EyeOffIcon, Loader2Icon, LockIcon, MessagesSquareIcon, SendIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/input'
import { normalizeError } from '@/lib/apiError'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useSendHrMessageMutation, useSendMyMessageMutation } from './workplaceReportsApi'

// The most characters in one message (the backend allows 2000)
const MAX_MESSAGE_LENGTH = 2000

// A small round marker beside each message: "HR", "You", the reporter's
// initials, or an eye icon for an anonymous reporter.
function SenderMark({ text, isAnonymous, isOwn }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold',
        isOwn ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground',
      )}
    >
      {isAnonymous ? <EyeOffIcon className="size-3.5" /> : text}
    </span>
  )
}

// First letters of up to two words: "Rahim Uddin" -> "RU"
function shortName(name) {
  const words = name.split(' ').filter(Boolean)
  let letters = ''
  for (const word of words.slice(0, 2)) {
    letters = letters + word[0].toUpperCase()
  }
  return letters
}

export function ReportMessages({ report, viewer }) {
  const [text, setText] = useState('')
  const [sendMyMessage, myState] = useSendMyMessageMutation()
  const [sendHrMessage, hrState] = useSendHrMessageMutation()
  const isSending = myState.isLoading || hrState.isLoading
  const listRef = useRef(null)
  const messageCount = report.messages.length

  // Keep the newest message in view when one arrives
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [messageCount])

  // Messages written by the viewer appear on the right side
  function isOwnMessage(from) {
    if (viewer === 'employee') {
      return from === 'reporter'
    }
    return from === 'hr'
  }

  // Who wrote a message, as this viewer sees it
  function sender(from) {
    if (from === 'hr') {
      return { name: 'HR', mark: 'HR', isAnonymous: false }
    }
    if (viewer === 'employee') {
      return { name: 'You', mark: 'You', isAnonymous: false }
    }
    // HR's view of the reporter. For an anonymous report the backend sends only
    // the name "Anonymous", so no identity can be shown here.
    if (report.reporter.isAnonymous) {
      return { name: 'Anonymous reporter', mark: '', isAnonymous: true }
    }
    return { name: report.reporter.name, mark: shortName(report.reporter.name), isAnonymous: false }
  }

  // Send the typed message to the other side
  async function handleSend(event) {
    event.preventDefault()
    const message = text.trim()
    if (!message || isSending) {
      return
    }
    try {
      if (viewer === 'employee') {
        await sendMyMessage({ id: report.id, text: message }).unwrap()
      } else {
        await sendHrMessage({ id: report.id, text: message }).unwrap()
      }
      setText('')
    } catch (error) {
      toast.error('Message not sent', { description: normalizeError(error).message })
    }
  }

  // Ctrl+Enter (Cmd+Enter on a Mac) sends; Enter alone starts a new line
  function handleKeyDown(event) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      handleSend(event)
    }
  }

  let description = 'Your conversation with HR about this report.'
  if (viewer === 'hr') {
    description = 'Your conversation with the reporter.'
    if (report.reporter.isAnonymous) {
      description = 'The reporter stays anonymous in this conversation.'
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="min-w-0">
          <CardTitle>
            Messages <span className="font-normal text-muted-foreground">({messageCount})</span>
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {messageCount === 0 ? (
          <div className="flex flex-col items-center gap-1.5 rounded-md border border-dashed px-4 py-8 text-center">
            <MessagesSquareIcon className="mb-1 size-6 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm font-medium">No messages yet</p>
            <p className="text-xs text-muted-foreground">{report.canMessage ? 'Write the first message below.' : 'No messages were exchanged.'}</p>
          </div>
        ) : (
          // Long conversations scroll inside the card
          <ul ref={listRef} aria-label="Conversation" className="-mx-1 flex max-h-[28rem] flex-col gap-4 overflow-y-auto px-1 py-1">
            {report.messages.map((message, index) => {
              const own = isOwnMessage(message.from)
              const who = sender(message.from)
              return (
                <li key={index} className={cn('flex items-end gap-2', own && 'flex-row-reverse')}>
                  <SenderMark text={who.mark} isAnonymous={who.isAnonymous} isOwn={own} />
                  <div className={cn('flex max-w-[85%] min-w-0 flex-col sm:max-w-[75%]', own ? 'items-end' : 'items-start')}>
                    <p className="mb-1 flex flex-wrap items-baseline gap-x-2 px-1 text-xs">
                      <span className="font-medium text-foreground">{who.name}</span>
                      <time dateTime={message.sentAt} className="text-muted-foreground">
                        {formatDateTime(message.sentAt)}
                      </time>
                    </p>
                    <p
                      className={cn(
                        'rounded-2xl px-3.5 py-2 text-sm break-words whitespace-pre-line',
                        own ? 'rounded-br-sm bg-accent text-accent-foreground' : 'rounded-bl-sm bg-muted text-foreground',
                      )}
                    >
                      {message.text}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}

        {/* Messaging stops after the report is Resolved */}
        {report.canMessage ? (
          <form onSubmit={handleSend} className="flex flex-col gap-2 border-t pt-4">
            <label htmlFor="message" className="sr-only">
              Message
            </label>
            <Textarea
              id="message"
              rows={3}
              maxLength={MAX_MESSAGE_LENGTH}
              placeholder={viewer === 'hr' ? 'Write a message to the reporter…' : 'Write a message to HR…'}
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={handleKeyDown}
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground tabular-nums">
                <span className="hidden sm:inline">Ctrl + Enter to send · </span>
                {text.length}/{MAX_MESSAGE_LENGTH}
              </p>
              <Button type="submit" disabled={isSending || !text.trim()}>
                {isSending ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <SendIcon aria-hidden="true" />}
                Send
              </Button>
            </div>
          </form>
        ) : (
          <p className="flex items-center gap-2 rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
            <LockIcon className="size-4 shrink-0" aria-hidden="true" />
            This report is resolved. Messaging is closed.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
