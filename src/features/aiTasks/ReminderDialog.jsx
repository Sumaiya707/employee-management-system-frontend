// Follow-up reminders: the AI drafts, the sender checks and sends.
//
// 1. FollowUpSection asked the backend to prepare the draft: PeopleDesk lists the
//    people who need to act (from real records) and the AI writes ONE message
//    with the placeholders {name} and {details}. This dialog shows that draft.
// 2. The sender edits the message, ticks the people and sees a preview for one
//    person exactly as they will receive it.
// 3. "Send" asks for a final confirmation, then the backend checks everything
//    again (own team only for a Department Head, once per person per day).
import { useState } from 'react'
import { Loader2Icon, SendIcon, SparklesIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { normalizeError } from '@/lib/apiError'
import { useSendRemindersMutation } from './aiTasksApi'

// The message one person receives: the placeholders filled in.
function fillIn(text, person) {
  return text.split('{name}').join(person.name.split(' ')[0]).split('{details}').join(person.details)
}

// Ticked at the start: everyone who can receive it and was not reminded today.
function firstChoice(draft) {
  return draft.recipients.filter((person) => person.hasAccount && !person.remindedToday).map((person) => person.employeeId)
}

export function ReminderDialog({ draft, onClose }) {
  const [send, sendState] = useSendRemindersMutation()
  const [title, setTitle] = useState(draft.title)
  const [text, setText] = useState(draft.text)
  const [chosen, setChosen] = useState(firstChoice(draft))
  const [confirming, setConfirming] = useState(false)
  const topic = draft.topic

  function toggle(employeeId) {
    if (chosen.includes(employeeId)) {
      setChosen(chosen.filter((id) => id !== employeeId))
    } else {
      setChosen([...chosen, employeeId])
    }
  }

  async function handleSend() {
    try {
      const result = await send({ topic: topic, employeeIds: chosen, title: title.trim(), text: text.trim() }).unwrap()
      if (result.sent.length > 0) {
        toast.success(result.sent.length + ' reminder(s) sent', {
          description: result.skipped.length > 0 ? result.skipped.length + ' skipped (already reminded today, no account, or no longer needed).' : undefined,
        })
      } else {
        toast.warning('No reminders sent', { description: result.skipped.length > 0 ? result.skipped[0].reason : undefined })
      }
      onClose()
    } catch (error) {
      setConfirming(false)
      toast.error('Not sent', { description: normalizeError(error).message })
    }
  }

  const previewPerson = draft.recipients.find((person) => chosen.includes(person.employeeId)) || null
  const canSend = chosen.length > 0 && title.trim().length >= 3 && text.trim().length >= 10

  return (
    <Dialog open onOpenChange={(open) => !open && !sendState.isLoading && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Reminders: {draft.topicTitle}</DialogTitle>
          <DialogDescription>Nothing is sent until you confirm. Each person only gets their own days or missing items.</DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4">
          {!confirming ? (
            <>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <SparklesIcon aria-hidden="true" className="size-3.5" />
                {draft.ai.status === 'ok' ? 'Drafted by AI. You can edit it.' : 'The AI was not used, so PeopleDesk wrote this draft. You can edit it.'}
              </p>
              <div className="space-y-1.5">
                <Label htmlFor="reminderTitle">Title</Label>
                <Input id="reminderTitle" maxLength={100} value={title} onChange={(event) => setTitle(event.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reminderText">Message</Label>
                <Textarea id="reminderText" rows={3} maxLength={400} value={text} onChange={(event) => setText(event.target.value)} />
                <p className="text-xs text-muted-foreground">
                  {'{name}'} becomes the person's first name, {'{details}'} their own days or missing items.
                </p>
              </div>

              <fieldset>
                <legend className="mb-2 text-sm font-medium">
                  Send to ({chosen.length} of {draft.recipients.length})
                </legend>
                <ul className="max-h-56 divide-y overflow-y-auto rounded-md border">
                  {draft.recipients.map((person) => {
                    const disabled = !person.hasAccount || person.remindedToday
                    return (
                      <li key={person.employeeId} className="px-3 py-2">
                        <label className="flex cursor-pointer items-start gap-2.5 text-sm">
                          <input
                            type="checkbox"
                            className="mt-0.5 size-4 accent-accent"
                            checked={chosen.includes(person.employeeId)}
                            disabled={disabled}
                            onChange={() => toggle(person.employeeId)}
                          />
                          <span className="min-w-0">
                            <span className="font-medium">{person.name}</span> <span className="text-muted-foreground">#{person.employeeCode}</span>
                            <span className="block text-[13px] text-muted-foreground">{person.details}</span>
                            {person.remindedToday ? <span className="block text-xs text-warning">Already reminded about this today</span> : null}
                            {!person.hasAccount ? <span className="block text-xs text-warning">No login account, cannot receive reminders</span> : null}
                          </span>
                        </label>
                      </li>
                    )
                  })}
                </ul>
              </fieldset>

              {previewPerson ? (
                <div className="rounded-md border bg-muted/40 p-3 text-sm">
                  <p className="text-xs text-muted-foreground">Preview for {previewPerson.name}</p>
                  <p className="mt-1 font-medium">{title}</p>
                  <p className="mt-0.5">{fillIn(text, previewPerson)}</p>
                </div>
              ) : null}
            </>
          ) : null}

          {confirming ? (
            <Alert variant="info">
              Send this reminder to {chosen.length} {chosen.length === 1 ? 'person' : 'people'} as an in-app notification? It is recorded in the Activity Log.
            </Alert>
          ) : null}
        </DialogBody>

        <DialogFooter>
          {confirming ? (
            <>
              <Button variant="outline" onClick={() => setConfirming(false)} disabled={sendState.isLoading}>
                Back
              </Button>
              <Button onClick={handleSend} disabled={sendState.isLoading}>
                {sendState.isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <SendIcon aria-hidden="true" />}
                Yes, send {chosen.length}
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button onClick={() => setConfirming(true)} disabled={!canSend}>
                <SendIcon aria-hidden="true" />
                Send {chosen.length} reminder{chosen.length === 1 ? '' : 's'}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
