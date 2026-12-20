// How one person's net salary is made up:
//   salary + additions - deductions = net salary
// Shared by the payroll page (HR) and My Payslips (employee), so both always show
// the same calculation. The backend worked out every amount; only the two
// subtotals are added up here.
//   pay          the amounts (backend: toAmounts in services/payroll.service.js)
//   adjustments  the manual additions and deductions that count
import { formatDate, formatMonth, formatTaka } from '@/lib/format'
import { cn } from '@/lib/utils'

// One row: a label on the left, an amount on the right.
//   sign  "+", "−" or nothing
function Row({ label, note, amount, sign = '', strong = false }) {
  return (
    <div className={cn('flex items-start justify-between gap-4 py-1.5 text-sm', strong && 'mt-1 border-t pt-2.5 font-semibold')}>
      <span className="min-w-0">
        {label}
        {note ? <span className="block text-xs font-normal break-words text-muted-foreground">{note}</span> : null}
      </span>
      <span className={cn('shrink-0 tabular-nums', sign === '−' && 'text-danger')}>
        {sign ? sign + ' ' : ''}
        {formatTaka(amount)}
      </span>
    </div>
  )
}

// One part of the calculation, with a small heading.
function Part({ title, children }) {
  return (
    <section className="pb-5">
      <h3 className="pb-1 text-xs font-medium text-muted-foreground">{title}</h3>
      {children}
    </section>
  )
}

export function PayBreakdown({ pay, adjustments }) {
  const isPartMonth = pay.employedDays < pay.daysInMonth
  const deductionDays = pay.unpaidLeaveDays + pay.absentDays
  const additions = adjustments.filter((item) => item.type === 'addition')
  const deductions = adjustments.filter((item) => item.type === 'deduction')
  const totalAdditions = pay.arrearsTotal + pay.additionsTotal
  const totalDeductions = pay.absenceDeduction + pay.deductionsTotal

  // For example "15 of 30 days (Nov 16, 2026 to Nov 30, 2026)".
  let partMonthNote = pay.employedDays + ' of ' + pay.daysInMonth + ' days'
  if (pay.employedFrom) {
    partMonthNote = partMonthNote + ' (' + formatDate(pay.employedFrom) + ' to ' + formatDate(pay.employedTo) + ')'
  }

  return (
    <div>
      <Part title="Salary">
        <Row label="Basic salary" amount={pay.basicSalary} />
        {pay.allowances.map((allowance) => (
          <Row key={allowance.name} label={allowance.name} amount={allowance.amount} />
        ))}
        <Row label="Gross salary" amount={pay.grossSalary} strong />
        {isPartMonth ? <Row label="Earned for part of the month" note={partMonthNote} amount={pay.earnedSalary} strong /> : null}
      </Part>

      {pay.arrears.length > 0 || additions.length > 0 ? (
        <Part title="Additions">
          {pay.arrears.map((item) => (
            <Row key={item.month} label={'Arrears for ' + formatMonth(item.month)} note="What was still owed for that month" amount={item.amount} sign="+" />
          ))}
          {additions.map((item) => (
            <Row key={item.id} label="Adjustment" note={item.reason} amount={item.amount} sign="+" />
          ))}
          <Row label="Total additions" amount={totalAdditions} sign="+" strong />
        </Part>
      ) : null}

      {deductionDays > 0 || deductions.length > 0 ? (
        <Part title="Deductions">
          {deductionDays > 0 ? (
            <Row
              label="Unpaid leave and absence"
              note={pay.unpaidLeaveDays + ' unpaid leave + ' + pay.absentDays + ' absent day(s), basic ÷ 30 per day'}
              amount={pay.absenceDeduction}
              sign="−"
            />
          ) : null}
          {deductions.map((item) => (
            <Row key={item.id} label="Adjustment" note={item.reason} amount={item.amount} sign="−" />
          ))}
          <Row label="Total deductions" amount={totalDeductions} sign="−" strong />
        </Part>
      ) : null}

      <div className="flex items-center justify-between gap-4 rounded-md bg-accent-soft px-4 py-3 font-semibold text-accent-soft-foreground">
        <span>Net salary</span>
        <span className="text-lg tabular-nums">{formatTaka(pay.netSalary)}</span>
      </div>
    </div>
  )
}
