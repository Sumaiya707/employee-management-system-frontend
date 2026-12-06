// Send messages between employees and HR (text only, no files).
// Used on both detail pages:
//   viewer = 'employee' -> the employee's own report
//   viewer = 'hr'       -> HR's view; the reporter is shown by name or as "Anonymous"
// Messages store only who wrote them ("reporter" or "hr"), never an account.
import { Loader2Icon, SendIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/input'
import { normalizeError } from '@/lib/apiError'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useSendHrMessageMutation, useSendMyMessageMutation } from './workplaceReportsApi'

export function ReportMessages({ report, viewer }) {
  const [text, setText] = useState('')
  const [sendMyMessage, myState] = useSendMyMessageMutation()
  const [sendHrMessage, hrState] = useSendHrMessageMutation()
  const isSending = myState.isLoading || hrState.isLoading

  // The name shown for each message writer
  function senderName(from) {
    if (viewer === 'employee') {
      if (from === 'reporter') {
        return 'You'
      }
      return 'HR'
    }
    if (from === 'hr') {
      return 'HR'
    }
    // Backend already sends "Anonymous" for anonymous reports
    return report.reporter.name
  }

  // Send the typed message to the other side
  async function handleSend(event) {
    event.preventDefault()
    const message = text.trim()
    if (!message) {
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

  // Messages written by the viewer appear on the right side
  function isOwnMessage(from) {
    if (viewer === 'employee') {
      return from === 'reporter'
    }
    return from === 'hr'
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Messages</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {report.messages.length === 0 ? <p className="text-sm text-muted-foreground">No messages yet.</p> : null}

        <ul className="flex flex-col gap-3">
          {report.messages.map((message, index) => (
            <li key={index} className={cn('flex flex-col', isOwnMessage(message.from) ? 'items-end' : 'items-start')}>
              <span
                className={cn(
                  'max-w-[85%] rounded-lg px-3 py-2 text-sm whitespace-pre-line',
                  isOwnMessage(message.from) ? 'bg-accent-soft text-accent-soft-foreground' : 'bg-muted text-foreground',
                )}
              >
                {message.text}
              </span>
              <span className="mt-1 text-[11px] text-muted-foreground">
                {senderName(message.from)} · {formatDateTime(message.sentAt)}
              </span>
            </li>
          ))}
        </ul>

        {/* Messaging stops after the report is Resolved */}
        {report.canMessage ? (
          <form onSubmit={handleSend} className="flex flex-col gap-2">
            <label htmlFor="message" className="sr-only">
              Message
            </label>
            <Textarea id="message" rows={3} maxLength={2000} placeholder="Write a message…" value={text} onChange={(event) => setText(event.target.value)} />
            <Button type="submit" size="sm" className="self-end" disabled={isSending || !text.trim()}>
              {isSending ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <SendIcon aria-hidden="true" />}
              Send
            </Button>
          </form>
        ) : (
          <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">This report is resolved. Messaging is closed.</p>
        )}
      </CardContent>
    </Card>
  )
}
