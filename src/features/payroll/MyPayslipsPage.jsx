// My Payslips (GET /api/payroll/my-payslips): the logged-in person's OWN finalised
// payslips, newest first. The backend always uses the account's own employee
// record, so no other person's payslip can be requested.
// Wide screens: the months on the left, the chosen payslip on the right.
// Smaller screens: a month list box above the payslip.
import { useState } from 'react'
import { FormField } from '@/components/FormField'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState, ErrorState, LoadingBlock } from '@/components/QueryState'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { NativeSelect } from '@/components/ui/input'
import { formatDate, formatMonth, formatTaka } from '@/lib/format'
import { cn } from '@/lib/utils'
import { PayBreakdown } from './PayBreakdown'
import { DAY_STATUS, PAYMENT_METHODS } from './payrollLabels'
import { useGetMyPayslipsQuery } from './payrollApi'

function Payslip({ payslip }) {
  // For example "2 Mar 2026 (Unpaid leave), 8 Mar 2026 (Absent (confirmed))".
  const deductedDays = []
  for (const day of payslip.deductedDays) {
    deductedDays.push(formatDate(day.date) + ' (' + DAY_STATUS[day.status].label + ')')
  }
  const position = [payslip.designation, payslip.department].filter(Boolean).join(', ')

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Payslip · {formatMonth(payslip.month)}</CardTitle>
          <CardDescription>
            {payslip.employeeName} · ID {payslip.employeeCode}
            {position ? ' · ' + position : ''}
          </CardDescription>
        </div>
        <Badge variant={payslip.payment ? 'success' : 'neutral'}>{payslip.payment ? 'Paid' : 'Not marked as paid yet'}</Badge>
      </CardHeader>
      <CardContent>
        <PayBreakdown pay={payslip} adjustments={payslip.adjustments} />
        {deductedDays.length > 0 ? <p className="mt-4 text-[13px] text-muted-foreground">Days deducted: {deductedDays.join(', ')}.</p> : null}
        {payslip.payment ? (
          <p className="mt-4 text-sm">
            Paid on {formatDate(payslip.payment.paidOn)} · {PAYMENT_METHODS[payslip.payment.method]}
          </p>
        ) : null}
        <p className="mt-4 text-xs text-muted-foreground">
          Approved and finalised on {formatDate(payslip.finalisedAt)}. Contact HR if something looks wrong.
        </p>
      </CardContent>
    </Card>
  )
}

// The payslips of one year, and their total.
function YearList({ year, payslips, chosenId, onChoose }) {
  let total = 0
  for (const payslip of payslips) {
    total = total + payslip.netSalary
  }
  return (
    <div>
      <p className="flex justify-between gap-3 border-b bg-muted/40 px-4 py-2 text-[13px]">
        <span className="font-medium">{year}</span>
        <span className="text-muted-foreground tabular-nums">Total {formatTaka(total)}</span>
      </p>
      <ul className="divide-y border-b">
        {payslips.map((payslip) => (
          <li key={payslip.id}>
            <button
              type="button"
              onClick={() => onChoose(payslip.id)}
              aria-current={payslip.id === chosenId ? 'true' : undefined}
              className={cn(
                'flex w-full items-center justify-between gap-3 border-l-2 px-4 py-3 text-left text-sm hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset',
                payslip.id === chosenId ? 'border-l-accent bg-muted font-medium' : 'border-l-transparent',
              )}
            >
              {formatMonth(payslip.month)}
              <span className="tabular-nums">{formatTaka(payslip.netSalary)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function MyPayslipsPage() {
  const payslips = useGetMyPayslipsQuery()
  // The chosen payslip; '' = the newest one.
  const [chosenId, setChosenId] = useState('')

  let content
  if (payslips.isLoading) {
    content = <LoadingBlock />
  } else if (payslips.isError) {
    content = <ErrorState error={payslips.error} onRetry={payslips.refetch} />
  } else if (payslips.data.length === 0) {
    content = (
      <Card>
        <EmptyState title="No payslips yet" text="Your payslip appears here when the payroll of a month is finalised." />
      </Card>
    )
  } else {
    const items = payslips.data
    const chosen = items.find((payslip) => payslip.id === chosenId) || items[0]

    // The years, newest first (the payslips are already sorted).
    const years = []
    for (const payslip of items) {
      const year = payslip.month.slice(0, 4)
      if (!years.includes(year)) {
        years.push(year)
      }
    }

    content = (
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[18rem_minmax(0,40rem)]">
        {/* Phones and tablets */}
        <FormField id="payslip-month" label="Month" className="lg:hidden">
          <NativeSelect id="payslip-month" value={chosen.id} onChange={(event) => setChosenId(event.target.value)}>
            {items.map((payslip) => (
              <option key={payslip.id} value={payslip.id}>
                {formatMonth(payslip.month) + ' · ' + formatTaka(payslip.netSalary)}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        {/* Wide screens */}
        <Card className="hidden overflow-hidden lg:block">
          {years.map((year) => (
            <YearList key={year} year={year} payslips={items.filter((payslip) => payslip.month.startsWith(year))} chosenId={chosen.id} onChoose={setChosenId} />
          ))}
        </Card>
        <Payslip payslip={chosen} />
      </div>
    )
  }

  return (
    <>
      <PageHeader title="My Payslips" description="Your net salary for every finalised month. Only you and the people who manage payroll can see it." />
      {content}
    </>
  )
}
