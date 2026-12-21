// "Fix my attendance": prepare and send ONE correction request to HR.
//
// Step 1  The employee types the REAL times (the AI never invents them) and,
//         optionally, a short note in their own words.
// Step 2  "Prepare with AI": the backend checks everything and the AI drafts the
//         reason. The employee sees exactly what will be sent, can edit the
//         reason, and confirms with "Send to HR". Nothing is saved before that.
import { useState } from 'react'
import { Loader2Icon, SparklesIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { normalizeError } from '@/lib/apiError'
import { usePrepareCorrectionMutation, useSubmitCorrectionMutation } from './aiTasksApi'

// The first field error, or the general message.
function errorText(error) {
  const problem = normalizeError(error)
  const fields = Object.values(problem.fieldErrors || {})
  return fields.length > 0 ? fields[0] : problem.message
}

export function CorrectionDialog({ problem, onClose }) {
  const [clockInTime, setClockInTime] = useState('')
  const [clockOutTime, setClockOutTime] = useState('')
  const [note, setNote] = useState('')
  const [draft, setDraft] = useState(null)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [prepare, prepareState] = usePrepareCorrectionMutation()
  const [submit, submitState] = useSubmitCorrectionMutation()
  const needsClockIn = problem.kind === 'no_attendance'
  // An earlier clock-out means the next morning, which only an overnight shift allows.
  const overnight = Boolean(problem.shift) && problem.shift.endTime < problem.shift.startTime

  // Times are "HH:MM" (24 h), so plain string comparison orders them.
  function clockOutProblem() {
    const start = needsClockIn ? clockInTime : problem.clockInTime
    if (!start || !clockOutTime) return null
    if (clockOutTime === start) return 'Clock-out must be after clock-in.'
    if (clockOutTime < start && !overnight) return 'Clock-out must be after clock-in (' + start + ').'
    return null
  }

  async function handlePrepare(event) {
    event.preventDefault()
    setError('')
    const timeProblem = clockOutProblem()
    if (timeProblem) {
      setError(timeProblem)
      return
    }
    const body = { workDate: problem.date, clockOutTime: clockOutTime }
    if (needsClockIn) body.clockInTime = clockInTime
    if (note.trim()) body.note = note.trim()
    try {
      const result = await prepare(body).unwrap()
      setDraft(result)
      setReason(result.reason)
    } catch (caught) {
      setError(errorText(caught))
    }
  }

  async function handleSend() {
    setError('')
    const body = { workDate: draft.workDate, clockOutTime: draft.clockOutTime, reason: reason }
    if (needsClockIn) body.clockInTime = draft.clockInTime
    try {
      await submit(body).unwrap()
      toast.success('Correction request sent to HR', { description: 'You will get a notification when HR decides.' })
      onClose()
    } catch (caught) {
      setError(errorText(caught))
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !submitState.isLoading && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Fix attendance for {problem.dayLabel}</DialogTitle>
          <DialogDescription>
            {problem.kind === 'missing_clock_out'
              ? 'You clocked in at ' + problem.clockInTime + ' but no clock-out was saved.'
              : 'A shift was planned, but no attendance was recorded.'}
            {problem.shift ? ' Shift: ' + problem.shift.name + ' ' + problem.shift.startTime + '–' + problem.shift.endTime + '.' : ''}
          </DialogDescription>
        </DialogHeader>

        {!draft ? (
          <form onSubmit={handlePrepare}>
            <DialogBody className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {needsClockIn ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="clockInTime">Time you really arrived *</Label>
                    <Input id="clockInTime" type="time" required value={clockInTime} onChange={(event) => setClockInTime(event.target.value)} />
                  </div>
                ) : null}
                <div className="space-y-1.5">
                  <Label htmlFor="clockOutTime">Time you really left *</Label>
                  <Input id="clockOutTime" type="time" required value={clockOutTime} onChange={(event) => setClockOutTime(event.target.value)} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="note">What happened? (optional, in your own words)</Label>
                <Textarea id="note" rows={2} maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} placeholder="For example: my phone battery died" />
              </div>
              <p className="text-xs text-muted-foreground">Only you know the real times, so the AI never fills them in. HR checks them before anything changes.</p>
              {error ? <Alert variant="danger">{error}</Alert> : null}
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={prepareState.isLoading}>
                {prepareState.isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <SparklesIcon aria-hidden="true" />}
                {prepareState.isLoading ? 'Preparing…' : 'Prepare with AI'}
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <>
            <DialogBody className="space-y-4">
              <p className="text-sm font-medium">Preview: this is what HR will receive</p>
              <dl className="grid grid-cols-2 gap-3 rounded-md border p-3 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">Day</dt>
                  <dd className="font-medium">{draft.dayLabel}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Times</dt>
                  <dd className="font-medium tabular-nums">
                    {draft.clockInTime} – {draft.clockOutTime}
                    {draft.clockOutNextDay ? ' (next day)' : ''}
                  </dd>
                </div>
              </dl>

              <div className="rounded-md border border-accent/25 bg-accent-soft px-3 py-2.5 text-sm text-accent-soft-foreground">
                <p className="flex items-center gap-1.5 text-xs font-medium">
                  <SparklesIcon aria-hidden="true" className="size-3.5" />
                  {draft.ai.status === 'ok' ? 'AI explanation' : 'What is wrong'}
                </p>
                <p className="mt-1">{draft.explanation}</p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reason">Reason for HR {draft.ai.status === 'ok' ? '(drafted by AI, you can edit it)' : '(you can edit it)'}</Label>
                <Textarea id="reason" rows={3} maxLength={300} value={reason} onChange={(event) => setReason(event.target.value)} />
              </div>

              <ul className="space-y-1 text-xs">
                {draft.checks.map((check) => (
                  <li key={check.text} className={check.level === 'warning' ? 'text-warning' : 'text-muted-foreground'}>
                    {check.level === 'warning' ? '⚠ ' : '✓ '}
                    {check.text}
                  </li>
                ))}
              </ul>
              {draft.ai.status !== 'ok' ? <p className="text-xs text-muted-foreground">The AI was not used for this draft, so PeopleDesk wrote it.</p> : null}
              {error ? <Alert variant="danger">{error}</Alert> : null}
            </DialogBody>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDraft(null)} disabled={submitState.isLoading}>
                Back
              </Button>
              <Button onClick={handleSend} disabled={submitState.isLoading || reason.trim().length < 5}>
                {submitState.isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
                Send to HR
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
