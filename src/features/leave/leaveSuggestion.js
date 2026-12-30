// Main purpose: Suggest a suitable leave type for an unplanned absence using balance rules.
// Suggests which leave type fits an unplanned absence, from one employee's
// balances (GET /api/leaves/balances). Leave types are set up by the admin, so
// nothing here knows names like "Casual leave": it only looks at the rules.
//
// Order (the first one that fits wins):
//   1. a paid yearly type with enough days left (the most days left first)
//   2. a paid type without a fixed limit
//   3. sick leave with enough days left (only the employee knows if they were ill)
//   4. an unpaid type
// "Once per employment" types (for example maternity leave) are left out: they
// are for a planned life event, not for a single missed day.
//
// This is only a suggestion. The employee chooses the leave type when they send
// the request, and the backend checks the balance again then.

export const SICK_LEAVE_CODE = 'sick_leave'

// True when the leave type has no limit or at least the needed days left.
function hasEnoughDays(balance, days) {
  return balance.remainingDays === null || balance.remainingDays >= days
}

// Sort helper that puts the leave type with the most remaining days first.
function mostDaysLeftFirst(a, b) {
  return b.remainingDays - a.remainingDays
}

/**
 * @param {Array<{ code, name, isPaid, allowanceRule, remainingDays }>} balances
 * @param {number} days how many working days the absence covers
 * @returns {{ balance: object, reason: string } | null} null when no active leave type fits
 */
export function suggestLeaveType(balances, days) {
  // Ignore once-per-employment types and prepare a readable day count.
  const usable = (balances || []).filter((balance) => balance.allowanceRule !== 'once_per_employment')
  const dayText = days === 1 ? '1 day' : days + ' days'

  // 1. Prefer a paid yearly type with enough days left.
  const paidYearly = usable
    .filter((balance) => balance.isPaid && balance.code !== SICK_LEAVE_CODE && balance.allowanceRule === 'per_year')
    .filter((balance) => hasEnoughDays(balance, days))
    .sort(mostDaysLeftFirst)
  if (paidYearly.length > 0) {
    const balance = paidYearly[0]
    return { balance: balance, reason: 'Paid leave with ' + balance.remainingDays + ' days left, enough for ' + dayText + '.' }
  }

  // 2. Try a paid type without a fixed limit.
  const paidOpen = usable.find((balance) => balance.isPaid && balance.code !== SICK_LEAVE_CODE && balance.allowanceRule === 'no_limit')
  if (paidOpen) {
    return { balance: paidOpen, reason: 'Paid leave without a fixed limit.' }
  }

  // 3. Try sick leave when enough days are left.
  const sick = usable.find((balance) => balance.code === SICK_LEAVE_CODE && hasEnoughDays(balance, days))
  if (sick) {
    return { balance: sick, reason: 'No other paid leave is left for ' + dayText + '. Fits only if they were ill.' }
  }

  // 4. Fall back to an unpaid type with enough days left.
  const unpaid = usable.find((balance) => !balance.isPaid && hasEnoughDays(balance, days))
  if (unpaid) {
    return { balance: unpaid, reason: 'No paid leave is left for ' + dayText + '.' }
  }

  // No active leave type fits this absence.
  return null
}
