// Main purpose: Show one leave request's details and let users review, cancel, or manage documents.
import { CheckIcon, DownloadIcon, EyeIcon, FileTextIcon, Loader2Icon, PaperclipIcon, RefreshCwIcon, XIcon } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { DetailList } from '@/components/DetailList'
import { FormField } from '@/components/FormField'
import { LeaveStatusBadge } from '@/components/StatusBadges'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { NativeSelect, Textarea } from '@/components/ui/input'
import { useSession } from '@/features/auth/useSession'
import { normalizeError } from '@/lib/apiError'
import { downloadReport, viewFile } from '@/lib/download'
import { balanceText, formatDate, formatDateTime, fullName, paidText } from '@/lib/format'
import {
  useAddLeaveDocumentMutation,
  useCancelLeaveMutation,
  useGetLeaveBalancesQuery,
  useReplaceLeaveDocumentMutation,
  useReviewLeaveMutation,
} from './leaveApi'
import { DOCUMENT_ACCEPT, MAX_DOCUMENTS, documentProblem, fileSizeText } from './leaveDocuments'

// The supporting documents of a request: View and Download for everyone who may
// see the request. canChange (the owner, while the request is pending) also shows
// Replace for each document and "Add document" while there are fewer than 2.
function DocumentsSection({ leave, canChange }) {
  const [addDocument, addState] = useAddLeaveDocumentMutation()
  const [replaceDocument, replaceState] = useReplaceLeaveDocumentMutation()
  // One hidden file picker, used for both adding and replacing.
  const fileInputRef = useRef(null)
  // Which document the picker replaces (null = the picker adds a new document).
  const [replacingId, setReplacingId] = useState(null)
  const busy = addState.isLoading || replaceState.isLoading
  // The documents' summary (older requests have none).
  const attachments = leave.attachments || []

  // Open the hidden file picker for a new document or for replacing one.
  function openPicker(documentId) {
    setReplacingId(documentId)
    fileInputRef.current.click()
  }

  // Check the chosen file, then upload it as a new or replacement document.
  async function handleFileChosen(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) {
      return
    }
    const problem = documentProblem(file)
    if (problem) {
      toast.error('Document not uploaded', { description: problem })
      return
    }
    try {
      // Replace the selected document, or add the file as a new document.
      if (replacingId) {
        await replaceDocument({ leaveId: leave.id, documentId: replacingId, file: file }).unwrap()
        toast.success('Document replaced')
      } else {
        await addDocument({ leaveId: leave.id, file: file }).unwrap()
        toast.success('Document uploaded')
      }
    } catch (error) {
      toast.error('Document not uploaded', { description: normalizeError(error).message })
    }
  }

  // The address of one document; the backend checks who may see it.
  function documentPath(attachment) {
    return '/leaves/' + leave.id + '/documents/' + attachment.id
  }

  async function view(attachment) {
    try {
      await viewFile(documentPath(attachment))
    } catch (error) {
      toast.error('Document not opened', { description: error.message })
    }
  }

  async function download(attachment) {
    try {
      await downloadReport(documentPath(attachment), { download: '1' }, attachment.fileName)
    } catch (error) {
      toast.error('Document not downloaded', { description: error.message })
    }
  }

  // When restricted documents are not sent (attachments is []), only
  // hasDocuments true / false arrives. So no file names, no View and no
  // Download; only this note when documents exist.
  if (leave.hasDocuments === true && attachments.length === 0) {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Supporting documents</p>
        <p className="text-sm text-muted-foreground">Documents attached — only HR can view them.</p>
      </div>
    )
  }

  // Nothing to show: no documents, and the user cannot add one.
  if (attachments.length === 0 && !canChange) {
    return null
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">Supporting documents</p>
      {attachments.length === 0 ? <p className="text-sm text-muted-foreground">No documents attached.</p> : null}
      <ul className="flex flex-col gap-1.5">
        {attachments.map((attachment) => (
          <li key={attachment.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <FileTextIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="min-w-0 truncate">{attachment.fileName}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{fileSizeText(attachment.size)}</span>
            </span>
            <span className="flex gap-1">
              <Button variant="row" size="icon-sm" className="px-0" onClick={() => view(attachment)} aria-label={'View ' + attachment.fileName} title="View">
                <EyeIcon aria-hidden="true" />
              </Button>
              <Button
                variant="row"
                size="icon-sm"
                className="px-0"
                onClick={() => download(attachment)}
                aria-label={'Download ' + attachment.fileName}
                title="Download"
              >
                <DownloadIcon aria-hidden="true" />
              </Button>
              {canChange ? (
                <Button
                  variant="row"
                  size="icon-sm"
                  className="px-0"
                  disabled={busy}
                  onClick={() => openPicker(attachment.id)}
                  aria-label={'Replace ' + attachment.fileName}
                  title="Replace"
                >
                  <RefreshCwIcon aria-hidden="true" />
                </Button>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
      {canChange ? (
        <>
          <input ref={fileInputRef} type="file" accept={DOCUMENT_ACCEPT} className="hidden" onChange={handleFileChosen} />
          {attachments.length < MAX_DOCUMENTS ? (
            <Button variant="outline" size="sm" className="self-start" disabled={busy} onClick={() => openPicker(null)}>
              {busy ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <PaperclipIcon aria-hidden="true" />}
              Add document
            </Button>
          ) : null}
          <p className="text-xs text-muted-foreground">PDF, JPG or PNG, at most 5 MB each, up to {MAX_DOCUMENTS} documents. Locked once the request is decided.</p>
        </>
      ) : null}
    </div>
  )
}

// How the days of an approved request are paid, e.g.
// "2 days Sick Leave (Paid), 3 days Unpaid leave (Unpaid)".
// Excess sick leave has no answer before HR decides.
function paymentText(leave) {
  if (leave.isExcess && leave.status === 'pending') {
    return 'Not decided yet'
  }
  if (!leave.allocations || leave.allocations.length < 2) {
    return paidText(leave.leaveTypeIsPaid)
  }
  const parts = []
  for (const part of leave.allocations) {
    parts.push(part.days + (part.days === 1 ? ' day ' : ' days ') + part.name + ' (' + paidText(part.isPaid) + ')')
  }
  return parts.join(', ')
}

// Sick leave above the balance: HR chooses what the extra days become.
//   excess    { treatment, leaveType, employeeAgreed, medicalCertificate }
//   onChange  called with the new values
//   balances  the employee's balances (for the other paid leave types)
function ExcessFields({ leave, excess, onChange, balances }) {
  // The other paid leave types that still have days left (null = no limit).
  const choices = []
  for (const row of balances) {
    if (row.isPaid && row.code !== leave.leaveType && (row.remainingDays === null || row.remainingDays > 0)) {
      choices.push(row)
    }
  }
  return (
    <div className="flex flex-col gap-4 rounded-md border p-4">
      <p className="text-[13px] text-muted-foreground">
        This request needs more sick leave than is left. The remaining sick days are used first; choose what the extra days become.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="excess-treatment" label="Extra days" required>
          <NativeSelect id="excess-treatment" value={excess.treatment} onChange={(event) => onChange({ ...excess, treatment: event.target.value })}>
            <option value="unpaid">Unpaid leave</option>
            <option value="paid_leave">Another paid leave</option>
          </NativeSelect>
        </FormField>
        <FormField id="excess-certificate" label="Medical certificate" required>
          <NativeSelect id="excess-certificate" value={excess.medicalCertificate} onChange={(event) => onChange({ ...excess, medicalCertificate: event.target.value })}>
            <option value="">Select…</option>
            <option value="received">Received</option>
            <option value="not_applicable">Not applicable</option>
          </NativeSelect>
        </FormField>
        {excess.treatment === 'paid_leave' ? (
          <>
            <FormField id="excess-type" label="Paid leave type" required>
              <NativeSelect id="excess-type" value={excess.leaveType} onChange={(event) => onChange({ ...excess, leaveType: event.target.value })}>
                <option value="">Select…</option>
                {choices.map((row) => (
                  <option key={row.code} value={row.code}>
                    {row.name + (row.remainingDays === null ? '' : ' (' + row.remainingDays + ' left)')}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            <label className="flex items-center gap-2 text-sm sm:pt-6">
              <input type="checkbox" className="size-4 accent-accent" checked={excess.employeeAgreed} onChange={(event) => onChange({ ...excess, employeeAgreed: event.target.checked })} />
              The employee agreed
            </label>
          </>
        ) : null}
      </div>
    </div>
  )
}

// One leave request with the actions the user may take on it:
//   canReview  approve / reject (leave:approve, HR / Super Admin, never your own)
//   canCancel  cancel own pending request (leave:request)
//   inDialog   false when the same details are shown as part of a page
export function LeaveDetails({ leave, canReview, canCancel, inDialog = true, onClose }) {
  // Track the session, review form, note, and cancel confirmation state.
  const { scope } = useSession()
  const [excess, setExcess] = useState({ treatment: 'unpaid', leaveType: '', employeeAgreed: false, medicalCertificate: '' })
  const [review, reviewState] = useReviewLeaveMutation()
  const [cancel, cancelState] = useCancelLeaveMutation()
  const [note, setNote] = useState('')
  const [noteError, setNoteError] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const busy = reviewState.isLoading || cancelState.isLoading
  const pending = leave.status === 'pending'

  // HR: approve or reject the request. decision is "approved" or "rejected".
  async function submitReview(decision) {
    setActionError(null)
    setNoteError(null)
    const trimmed = note.trim()
    if (decision === 'rejected' && trimmed.length < 3) {
      setNoteError('A note is required when rejecting (at least 3 characters)')
      return
    }
    // Approving sick leave above the balance: the treatment and a reason are required.
    let excessBody
    if (leave.isExcess && decision === 'approved') {
      if (trimmed.length < 3) {
        setNoteError('Write the reason for this decision (at least 3 characters)')
        return
      }
      if (excess.medicalCertificate === '') {
        setActionError('Choose whether the medical certificate was received.')
        return
      }
      excessBody = { treatment: excess.treatment, medicalCertificate: excess.medicalCertificate }
      if (excess.treatment === 'paid_leave') {
        if (excess.leaveType === '' || !excess.employeeAgreed) {
          setActionError('Choose the other paid leave type and confirm that the employee agreed.')
          return
        }
        excessBody.leaveType = excess.leaveType
        excessBody.employeeAgreed = true
      }
    }
    try {
      await review({ id: leave.id, decision: decision, note: trimmed, excess: excessBody }).unwrap()
      toast.success(decision === 'approved' ? 'Leave request approved' : 'Leave request rejected')
      onClose()
    } catch (error) {
      const problem = normalizeError(error)
      if (problem.fieldErrors.note) setNoteError(problem.fieldErrors.note)
      else if (problem.fieldErrors.excess) setActionError(problem.fieldErrors.excess)
      else setActionError(problem.message)
    }
  }

  // Employee: cancel their own pending request.
  async function cancelRequest() {
    setActionError(null)
    try {
      await cancel(leave.id).unwrap()
      toast.success('Leave request cancelled')
      onClose()
    } catch (error) {
      setActionError(normalizeError(error).message)
    }
  }

  // Sick leave above the balance is decided by HR or the Super Admin only.
  const isForHrOnly = leave.isExcess === true && scope !== 'all'
  const showReview = canReview && pending && !isForHrOnly
  const showCancel = canCancel && pending

  // ---- The employee's balance, shown to the reviewer ----
  // The year of the request: the year of its first day ("2026-05-04" -> 2026).
  const leaveYear = Number(leave.startDate.slice(0, 4))
  let employeeId
  if (leave.employee) {
    employeeId = leave.employee.id
  }
  // Loaded only while the request can be reviewed AND its employee is known
  // (skip: true = do not load). Without an employeeId the backend would answer
  // with the reviewer's OWN balance, so in that case nothing is loaded.
  const balances = useGetLeaveBalancesQuery({ employeeId: employeeId, year: leaveYear }, { skip: !showReview || !employeeId })

  // The balance of this request's leave type, found by its code.
  // It is not found when the leave type is inactive or does not exist any more.
  let reviewBalance = null
  if (showReview && balances.data) {
    for (const row of balances.data.balances) {
      if (row.code === leave.leaveType) {
        reviewBalance = row
      }
    }
  }

  // The balance line, and a reason why Approve is blocked (or null).
  // This request is still pending, so its days are ALREADY inside pendingDays:
  // approving only moves them from pending to used. Approving is blocked when
  // approved + pending days are more than the current allowance, which shows as a
  // remaining balance below zero. (The backend checks the same rule again.)
  let balanceLine = null
  let approveProblem = null
  if (reviewBalance) {
    if (reviewBalance.allowanceRule === 'once_per_employment') {
      balanceLine = leave.leaveTypeName + ' balance for the whole employment: ' + balanceText(reviewBalance)
    } else {
      balanceLine = leave.leaveTypeName + ' balance in ' + leaveYear + ': ' + balanceText(reviewBalance)
    }
    // (Sick leave above the balance has its own choices instead, see ExcessFields.)
    if (!leave.isExcess && reviewBalance.remainingDays !== null && reviewBalance.remainingDays < 0) {
      const totalDays = reviewBalance.approvedDays + reviewBalance.pendingDays
      const overDays = 0 - reviewBalance.remainingDays
      approveProblem =
        'This request cannot be approved: approved and pending days add up to ' + totalDays + ', which is ' + overDays +
        ' more than the current allowance of ' + reviewBalance.allowanceDays +
        '. You can reject this or another pending request, or ask the Super Admin to raise the allowance.'
    }
  }
  // The balances have loaded, but this leave type is not among them.
  const balanceMissing = showReview && Boolean(balances.data) && reviewBalance === null

  // Cancelling takes two clicks: "Cancel request", then "Yes, cancel request".
  const showCancelButton = showCancel && !confirmCancel
  const isConfirmingCancel = showCancel && confirmCancel

  // Which review button shows a spinner. RTK Query keeps the arguments of the
  // last review request in reviewState.originalArgs ({ id, decision, note }).
  let clickedDecision = null
  if (reviewState.originalArgs) {
    clickedDecision = reviewState.originalArgs.decision
  }
  const isApproving = reviewState.isLoading && clickedDecision === 'approved'
  const isRejecting = reviewState.isLoading && clickedDecision === 'rejected'

  // The details to show. The last three exist only for some requests.
  const detailItems = [
    { label: 'Status', value: <LeaveStatusBadge status={leave.status} /> },
    // Empty (shown as "—") for old requests whose code has no leave type.
    { label: 'Payment', value: paymentText(leave) },
    { label: 'Days', value: leave.days + (leave.days === 1 ? ' day' : ' days') },
    { label: 'First day', value: formatDate(leave.startDate) },
    { label: 'Last day', value: formatDate(leave.endDate) },
    { label: 'Reason', value: leave.reason, wide: true },
    { label: 'Submitted', value: formatDateTime(leave.createdAt) },
  ]
  if (leave.excessReview) {
    detailItems.push({ label: 'Medical certificate', value: leave.excessReview.medicalCertificate === 'received' ? 'Received' : 'Not applicable' })
  }
  if (leave.cancelledAt) {
    detailItems.push({ label: 'Cancelled', value: formatDateTime(leave.cancelledAt) })
  }
  if (leave.reviewedBy) {
    detailItems.push({ label: 'Reviewed by', value: fullName(leave.reviewedBy) + ' · ' + formatDateTime(leave.reviewedAt) })
  }
  if (leave.reviewNote) {
    detailItems.push({ label: 'Review note', value: leave.reviewNote, wide: true })
  }

  return (
    <>
      {inDialog ? (
        <DialogHeader>
          <DialogTitle>{leave.leaveTypeName}</DialogTitle>
          <DialogDescription>
            {fullName(leave.employee)} · #{leave.employee ? leave.employee.employeeCode : ''}
          </DialogDescription>
        </DialogHeader>
      ) : (
        <div className="border-b px-5 py-4">
          <h2 className="text-lg font-semibold">{fullName(leave.employee)}</h2>
          <p className="text-[13px] text-muted-foreground">
            {leave.leaveTypeName} · #{leave.employee ? leave.employee.employeeCode : ''}
          </p>
        </div>
      )}
      <DialogBody className="flex flex-col gap-5">
        {/* Show errors, request details, documents, balance warnings, and review fields. */}
        {actionError ? <Alert variant="danger">{actionError}</Alert> : null}
        <DetailList items={detailItems} />
        {/* Documents can be changed only by the owner (canCancel) while the request is pending. */}
        <DocumentsSection leave={leave} canChange={showCancel} />
        {balanceLine ? <p className="text-[13px] text-muted-foreground">{balanceLine}</p> : null}
        {balanceMissing ? <p className="text-[13px] text-muted-foreground">Balance not shown: this leave type is inactive or no longer exists.</p> : null}
        {approveProblem ? <Alert variant="danger">{approveProblem}</Alert> : null}
        {leave.isExcess && pending && !showReview ? <Alert variant="warning">This sick leave is above the balance. HR or the Super Admin reviews it.</Alert> : null}
        {showReview && leave.isExcess ? <ExcessFields leave={leave} excess={excess} onChange={setExcess} balances={balances.data ? balances.data.balances : []} /> : null}
        {showReview ? (
          <FormField id="review-note" label="Note to the employee" error={noteError} hint={leave.isExcess ? 'Required: the reason for the decision' : 'Required when rejecting'}>
            <Textarea
              id="review-note"
              rows={2}
              maxLength={300}
              value={note}
              onChange={(event) => {
                setNote(event.target.value)
                // Long enough now: the "write a reason" message is no longer true.
                if (event.target.value.trim().length >= 3) {
                  setNoteError(null)
                }
              }}
              aria-invalid={noteError ? true : undefined}
              aria-describedby={noteError ? 'review-note-error' : 'review-note-hint'}
            />
          </FormField>
        ) : null}
        {isConfirmingCancel ? <Alert variant="warning">Cancel this request? This cannot be undone, but you can submit a new request.</Alert> : null}
      </DialogBody>
      <DialogFooter>
        {inDialog ? (
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Close
          </Button>
        ) : null}
        {showCancelButton ? (
          <Button variant="destructive-outline" onClick={() => setConfirmCancel(true)}>
            Cancel request
          </Button>
        ) : null}
        {isConfirmingCancel ? (
          <Button variant="destructive" onClick={cancelRequest} disabled={busy}>
            {cancelState.isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
            Yes, cancel request
          </Button>
        ) : null}
        {showReview ? (
          <>
            <Button variant="destructive-outline" onClick={() => submitReview('rejected')} disabled={busy}>
              {isRejecting ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <XIcon aria-hidden="true" />}
              Reject
            </Button>
            {/* Approve is disabled when the balance check fails; Reject always stays available. */}
            <Button onClick={() => submitReview('approved')} disabled={busy || approveProblem !== null}>
              {isApproving ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <CheckIcon aria-hidden="true" />}
              Approve
            </Button>
          </>
        ) : null}
      </DialogFooter>
    </>
  )
}

// Dialog wrapper that renders the details only when a leave request is selected.
export function LeaveDetailsDialog({ leave, canReview, canCancel, onOpenChange }) {
  return (
    <Dialog open={Boolean(leave)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        {leave ? <LeaveDetails key={leave.id} leave={leave} canReview={canReview} canCancel={canCancel} onClose={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  )
}
