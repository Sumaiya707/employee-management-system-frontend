// Texts and colours of the payroll pages (the values match the backend).

// Status of a run: text and badge colour.
export const RUN_STATUS = {
  draft: { label: 'Draft', variant: 'neutral' },
  submitted: { label: 'Waiting for approval', variant: 'warning' },
  returned: { label: 'Returned', variant: 'danger' },
  finalised: { label: 'Finalised', variant: 'success' },
}

// The two payrolls of a month (HR never sees the second one).
export const GROUP_LABELS = {
  staff: 'Employees and Department Heads',
  hr: 'HR staff',
}

export const HISTORY_LABELS = {
  created: 'Created',
  submitted: 'Submitted',
  returned: 'Returned',
  finalised: 'Approved and finalised',
}

// What one calendar day counts as in the payroll (backend: models/PayrollLine.js).
//   open: HR must solve it before the payroll can be submitted
export const DAY_STATUS = {
  worked: { label: 'Worked', variant: 'success' },
  holiday: { label: 'Holiday', variant: 'neutral' },
  day_off: { label: 'Day off', variant: 'neutral' },
  paid_leave: { label: 'Paid leave', variant: 'accent' },
  reviewed_paid: { label: 'Paid (HR decided)', variant: 'success' },
  unpaid_leave: { label: 'Unpaid leave', variant: 'danger' },
  absent: { label: 'Absent (confirmed)', variant: 'danger' },
  no_attendance: { label: 'No attendance', variant: 'warning', open: true },
  incomplete: { label: 'No clock-out', variant: 'warning', open: true },
  pending_leave: { label: 'Leave pending', variant: 'warning', open: true },
  unknown_leave: { label: 'Leave: paid or unpaid?', variant: 'warning', open: true },
}

// The days HR may decide on the payroll page.
export const REVIEWABLE_DAYS = ['no_attendance', 'incomplete', 'unknown_leave', 'absent']

// What has to happen next with a payroll, for the logged-in user.
export function nextStepText(run, canManage, isSuperAdmin) {
  if (run.status === 'finalised') {
    return 'Approved and locked. Everyone in it can see their payslip.'
  }
  if (run.status === 'submitted') {
    return isSuperAdmin ? 'Next: check the amounts, then approve or return it.' : 'Waiting for the Super Admin to approve it.'
  }
  // Draft or returned.
  if (!canManage) {
    return 'HR is preparing this payroll.'
  }
  if (run.totals.issues > 0) {
    return 'Next: solve the problems of ' + peopleText(run.totals.issues) + ', then submit.'
  }
  return run.status === 'returned' ? 'Next: correct it and submit it again.' : 'Next: check the amounts and submit it for approval.'
}

// How a salary was paid (backend: models/SalaryPayment.js).
export const PAYMENT_METHODS = {
  cash: 'Cash',
  bkash: 'bKash',
  sslcommerz: 'SSLCommerz',
  bank_transfer: 'Bank transfer',
  debit_card: 'Debit card',
  credit_card: 'Credit card',
  other: 'Other',
}

// "1 person" / "3 people"
export function peopleText(count) {
  if (count === 1) {
    return '1 person'
  }
  return count + ' people'
}
