// HR: attendance correction requests waiting for a decision.
//
// Each request shows who and which day, the times (recorded and requested) in
// separate fields, the employee's reason, and the checks worked out by
// PeopleDesk (warnings in their own box). Only HR decides:
//   Apply  -> confirm dialog showing the exact change; the backend then runs the
//             normal HR correction (with all of its checks)
//   Reject -> a note is required
import { useState } from 'react'
import { CalendarIcon, CheckIcon, CircleCheckIcon, Loader2Icon, TriangleAlertIcon, XIcon } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { UserAvatar } from '@/components/UserAvatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { normalizeError } from '@/lib/apiError'
import { cn } from '@/lib/utils'
import { AiTaskSection } from './AiTaskSection'
import { useApplyCorrectionMutation, useGetPendingCorrectionsQuery, useRejectCorrectionMutation } from './aiTasksApi'

function ApplyDialog({ item, onClose }) {
  const [note, setNote] = useState('')
  const [apply, applyState] = useApplyCorrectionMutation()

  async function handleApply() {
    try {
      await apply({ id: item.id, note: note.trim() }).unwrap()
      toast.success('Correction applied', { description: item.employee.name + ' has been notified.' })
      onClose()
    } catch (error) {
      toast.error('Not applied', { description: normalizeError(error).message })
    }
  }

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title="Apply this correction?"
      description="The attendance record changes as shown below. This is saved in the record's history and the Activity Log."
      confirmText="Apply correction"
      isWorking={applyState.isLoading}
      onConfirm={handleApply}
    >
      <div className="space-y-3 text-sm">
        <p>
          <span className="font-medium">{item.employee.name}</span> (#{item.employee.employeeCode}), {item.dayLabel}
        </p>
        <div className="rounded-md border p-3 tabular-nums">
          {item.kind === 'missing_clock_out' ? (
            <p>
              Clock-out: <span className="text-muted-foreground line-through">none</span> → <span className="font-semibold">{item.clockOutTime}</span> (clock-in stays {item.clockInTime})
            </p>
          ) : (
            <p>
              New attendance record: <span className="font-semibold">{item.clockInTime} – {item.clockOutTime}</span>
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="applyNote">Your note (optional)</Label>
          <Input id="applyNote" maxLength={200} value={note} onChange={(event) => setNote(event.target.value)} placeholder="For example: confirmed with the supervisor" />
        </div>
      </div>
    </ConfirmDialog>
  )
}

function RejectDialog({ item, onClose }) {
  const [note, setNote] = useState('')
  const [reject, rejectState] = useRejectCorrectionMutation()

  async function handleReject() {
    try {
      await reject({ id: item.id, note: note.trim() }).unwrap()
      toast.success('Request rejected', { description: item.employee.name + ' has been notified.' })
      onClose()
    } catch (error) {
      toast.error('Not rejected', { description: normalizeError(error).message })
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !rejectState.isLoading && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Reject this request?</DialogTitle>
          <DialogDescription>The attendance record does not change. The employee sees your note.</DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-1.5">
          <Label htmlFor="rejectNote">Why? (required)</Label>
          <Textarea id="rejectNote" rows={3} maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} />
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={rejectState.isLoading}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleReject} disabled={rejectState.isLoading || note.trim().length < 3}>
            {rejectState.isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
            Reject request
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// One time field: a small label above the value.
//   tone "requested" marks what the employee asks for.
function TimeField({ label, value, note, tone }) {
  return (
    <div className="min-w-0 rounded-md border bg-muted/30 px-3 py-2">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn('mt-0.5 text-[15px] font-semibold tabular-nums', tone === 'requested' ? 'text-foreground' : 'text-muted-foreground')}>{value}</p>
      {note ? <p className={cn('text-[11px]', tone === 'requested' ? 'font-medium text-accent' : 'text-muted-foreground')}>{note}</p> : null}
    </div>
  )
}

// The person's first and last name for the initials (the list only has the full name).
function namePerson(name) {
  const parts = name.split(' ')
  return { firstName: parts[0], lastName: parts.length > 1 ? parts[parts.length - 1] : '' }
}

function RequestItem({ item, onApply, onReject }) {
  const isMissingOut = item.kind === 'missing_clock_out'
  const warnings = item.checks.filter((check) => check.level === 'warning')
  const notes = item.checks.filter((check) => check.level !== 'warning')

  // Things HR must know before deciding (from PeopleDesk, not from the employee).
  const blockers = []
  if (!item.stillNeeded) {
    blockers.push('This day no longer has this problem (it may have been corrected already). Reject it with a note.')
  }
  if (item.isOwn) {
    blockers.push('This is your own attendance. Another HR person must decide it.')
  }

  return (
    <li className="space-y-4 p-4 sm:p-5">
      {/* Who, which day, what kind of request */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <UserAvatar person={namePerson(item.employee.name)} className="size-9" />
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold text-foreground">{item.employee.name}</p>
            <p className="truncate text-[13px] text-muted-foreground">
              #{item.employee.employeeCode}
              {item.employee.department ? ' · ' + item.employee.department : ''}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-foreground">
            <CalendarIcon className="size-3.5 text-muted-foreground" aria-hidden="true" />
            {item.dayLabel}
          </span>
          <Badge variant="neutral">{isMissingOut ? 'Missing clock-out' : 'No attendance recorded'}</Badge>
        </div>
      </div>

      {/* The times, each in its own field */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <TimeField label="Clock-in" value={item.clockInTime} note={isMissingOut ? 'Recorded, stays' : 'Requested'} tone={isMissingOut ? 'recorded' : 'requested'} />
        <TimeField label="Clock-out" value={item.clockOutTime} note={isMissingOut ? 'Requested (none recorded)' : 'Requested'} tone="requested" />
        <div className="col-span-2 sm:col-span-1">
          <TimeField label="Planned shift" value={item.shift ? item.shift.startTime + ' – ' + item.shift.endTime : 'None planned'} />
        </div>
      </div>

      {/* The employee's own words */}
      <div>
        <p className="mb-1 text-xs font-medium text-muted-foreground">Employee's reason</p>
        <p className="border-l-2 border-accent/50 pl-3 text-sm break-words text-foreground">{item.reason}</p>
      </div>

      {/* Checks by PeopleDesk: warnings in one restrained box, the rest as quiet notes.
          reviewNotice (unusual hours) comes first: a hint for HR to verify, never a decision. */}
      {warnings.length > 0 || blockers.length > 0 || item.reviewNotice ? (
        <div className="rounded-md border border-warning/25 bg-warning-soft/60 px-3 py-2.5">
          {item.reviewNotice ? (
            <div className="mb-2 border-b border-warning/20 pb-2">
              <p className="text-[13px] font-semibold text-foreground">{item.reviewNotice.title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{item.reviewNotice.text}</p>
            </div>
          ) : null}
          <ul className="space-y-1">
            {blockers.concat(warnings.map((check) => check.text)).map((text) => (
              <li key={text} className="flex gap-2 text-[13px] text-foreground">
                <TriangleAlertIcon className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden="true" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {notes.length > 0 ? (
        <ul className="space-y-1">
          {notes.map((check) => (
            <li key={check.text} className="flex gap-2 text-xs text-muted-foreground">
              <CircleCheckIcon className="mt-px size-3.5 shrink-0 text-success" aria-hidden="true" />
              <span>{check.text}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {/* The decision (each opens a confirmation first) */}
      <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:items-center sm:justify-end">
        <Button variant="outline" onClick={() => onReject(item)} disabled={item.isOwn}>
          <XIcon aria-hidden="true" />
          Reject
        </Button>
        <Button onClick={() => onApply(item)} disabled={!item.stillNeeded || item.isOwn}>
          <CheckIcon aria-hidden="true" />
          Apply correction
        </Button>
      </div>
    </li>
  )
}

export function CorrectionReviewSection() {
  const pending = useGetPendingCorrectionsQuery(undefined, { refetchOnFocus: true })
  const [applying, setApplying] = useState(null)
  const [rejecting, setRejecting] = useState(null)
  // The user's own attendance requests belong in My Work, never in their own
  // review list (the backend refuses self-review as well).
  const requests = (pending.data || []).filter((item) => !item.isOwn)

  return (
    <AiTaskSection
      id="pending-decisions"
      title="Attendance correction requests"
      count={pending.data ? requests.length : null}
      hint="Requested by employees. PeopleDesk checks the records and permissions; nothing changes until you confirm Apply."
    >
      <Card className="overflow-hidden">
        {pending.isLoading ? <LoadingRows rows={3} /> : null}
        {pending.isError ? <ErrorState error={pending.error} onRetry={pending.refetch} /> : null}
        {pending.data && requests.length === 0 ? (
          <EmptyState title="No correction requests waiting" text="Requests from employees appear here. Your own requests stay in My Work." className="py-8" />
        ) : null}
        {requests.length > 0 ? (
          <ul className="divide-y">
            {requests.map((item) => (
              <RequestItem key={item.id} item={item} onApply={setApplying} onReject={setRejecting} />
            ))}
          </ul>
        ) : null}
      </Card>
      {applying ? <ApplyDialog item={applying} onClose={() => setApplying(null)} /> : null}
      {rejecting ? <RejectDialog item={rejecting} onClose={() => setRejecting(null)} /> : null}
    </AiTaskSection>
  )
}
