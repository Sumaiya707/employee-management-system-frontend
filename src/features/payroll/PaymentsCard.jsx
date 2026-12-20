// The payments of a finalised payroll: who is paid, who is not, and a form to
// record it. The payroll itself never changes: it stays "Finalised".
//   HR / Super Admin (payroll:manage)  record payments
//   Super Admin                        cancel a wrong record
import { BanknoteIcon } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { SegmentedTabs } from '@/components/ui/tabs'
import { useSession } from '@/features/auth/useSession'
import { formatDate, formatDateTime, formatTaka } from '@/lib/format'
import { CancelPaymentDialog, RecordPaymentDialog } from './PaymentDialogs'
import { PAYMENT_METHODS } from './payrollLabels'

// "bKash · TRX123 · Dec 11, 2026"
function paymentText(payment) {
  return [PAYMENT_METHODS[payment.method], payment.reference, formatDate(payment.paidOn)].filter(Boolean).join(' · ')
}

// One person: a tick box (not paid yet) or the payment.
function PersonRow({ line, payment, canRecord, isTicked, onTick, onCancel }) {
  const boxId = 'pay-' + line.id
  let status = <Badge variant="warning">Not paid yet</Badge>
  if (payment) {
    status = <Badge variant="success">Paid</Badge>
  } else if (line.netSalary <= 0) {
    status = <Badge variant="neutral">Nothing to pay</Badge>
  }
  const canTick = canRecord && !payment && line.netSalary > 0

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 text-sm">
      {canTick ? <input id={boxId} type="checkbox" className="size-4 shrink-0 accent-accent" checked={isTicked} onChange={onTick} /> : null}
      <label htmlFor={canTick ? boxId : undefined} className="min-w-0 flex-1 basis-40">
        <span className="block font-medium">{line.employeeName}</span>
        <span className="block text-xs text-muted-foreground">ID {line.employeeCode}</span>
        {payment ? (
          <span className="block text-xs break-words text-muted-foreground">
            {paymentText(payment)} · recorded by {payment.recordedBy}
            {payment.note ? ' · “' + payment.note + '”' : ''}
          </span>
        ) : null}
      </label>
      {status}
      <span className="font-medium tabular-nums sm:w-28 sm:text-right">{formatTaka(line.netSalary)}</span>
      {onCancel && payment ? (
        <Button variant="row-danger" size="sm" onClick={onCancel}>
          Cancel
          <span className="sr-only"> the payment of {line.employeeName}</span>
        </Button>
      ) : null}
    </li>
  )
}

export function PaymentsCard({ run }) {
  const { can, isSuperAdmin } = useSession()
  // "all", "unpaid" or "paid"
  const [show, setShow] = useState('all')
  // The ids of the ticked people.
  const [ticked, setTicked] = useState([])
  const [isRecording, setIsRecording] = useState(false)
  // The payment being cancelled, or null.
  const [cancelling, setCancelling] = useState(null)

  const cancelledPayments = run.payments.filter((payment) => payment.isCancelled)

  // The payment of each person that counts: { lineId: payment }.
  const paymentOf = {}
  for (const payment of run.payments) {
    if (!payment.isCancelled) {
      paymentOf[payment.lineId] = payment
    }
  }
  const nameOf = {}
  for (const line of run.lines) {
    nameOf[line.id] = line.employeeName
  }

  const paid = run.lines.filter((line) => paymentOf[line.id])
  const unpaid = run.lines.filter((line) => !paymentOf[line.id] && line.netSalary > 0)
  let paidAmount = 0
  for (const line of paid) {
    paidAmount = paidAmount + line.netSalary
  }
  // Only people who are still unpaid (someone else may have recorded a payment).
  const chosen = unpaid.filter((line) => ticked.includes(line.id))

  let shown = run.lines
  if (show === 'paid') {
    shown = paid
  }
  if (show === 'unpaid') {
    shown = unpaid
  }

  const canRecord = can('payroll:manage') && unpaid.length > 0

  function toggle(lineId) {
    if (ticked.includes(lineId)) {
      setTicked(ticked.filter((id) => id !== lineId))
    } else {
      setTicked([...ticked, lineId])
    }
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex-wrap pb-4">
        <div>
          <CardTitle>Payments</CardTitle>
          <CardDescription>
            {paid.length} of {paid.length + unpaid.length} paid · {formatTaka(paidAmount)} of {formatTaka(run.totals.net)}. A record only: PeopleDesk does not send
            money.
          </CardDescription>
        </div>
        {canRecord ? (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setTicked(chosen.length === unpaid.length ? [] : unpaid.map((line) => line.id))}>
              {chosen.length === unpaid.length ? 'Untick everyone' : 'Tick everyone unpaid'}
            </Button>
            <Button onClick={() => setIsRecording(true)} disabled={chosen.length === 0}>
              <BanknoteIcon aria-hidden="true" />
              Record payment{chosen.length > 0 ? ' (' + chosen.length + ')' : ''}
            </Button>
          </div>
        ) : null}
      </CardHeader>
      <div className="border-t p-4">
        <SegmentedTabs
          label="Payments shown"
          size="sm"
          options={[
            { value: 'all', label: 'Everyone' },
            { value: 'unpaid', label: 'Not paid (' + unpaid.length + ')' },
            { value: 'paid', label: 'Paid (' + paid.length + ')' },
          ]}
          value={show}
          onChange={setShow}
        />
      </div>
      {shown.length === 0 ? <p className="border-t px-5 py-4 text-sm text-muted-foreground">{show === 'paid' ? 'Nobody is marked as paid yet.' : 'Everyone is paid.'}</p> : null}
      <ul className="divide-y border-t">
        {shown.map((line) => {
          const payment = paymentOf[line.id]
          return (
            <PersonRow
              key={line.id}
              line={line}
              payment={payment}
              canRecord={canRecord}
              isTicked={ticked.includes(line.id)}
              onTick={() => toggle(line.id)}
              onCancel={isSuperAdmin ? () => setCancelling({ ...payment, employeeName: line.employeeName }) : null}
            />
          )
        })}
      </ul>

      {cancelledPayments.length > 0 ? (
        <details className="border-t px-5 py-3 text-sm">
          <summary className="cursor-pointer text-muted-foreground">Cancelled payment records ({cancelledPayments.length})</summary>
          <ul className="mt-3 flex flex-col gap-3">
            {cancelledPayments.map((payment) => (
              <li key={payment.id}>
                <span className="line-through">
                  {nameOf[payment.lineId]} · {formatTaka(payment.amount)} · {paymentText(payment)}
                </span>
                <span className="block text-xs text-muted-foreground">
                  Cancelled by {payment.cancelledBy} · {formatDateTime(payment.cancelledAt)}: “{payment.cancelReason}”
                </span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      <RecordPaymentDialog
        run={run}
        lines={isRecording ? chosen : []}
        onClose={(wasRecorded) => {
          setIsRecording(false)
          if (wasRecorded) {
            setTicked([])
          }
        }}
      />
      <CancelPaymentDialog run={run} payment={cancelling} onClose={() => setCancelling(null)} />
    </Card>
  )
}
