// The "To decide" list in one place, used by the inbox (LeaveInbox) and by the
// count on the "To decide" tab (LeavePage), so both always show the same number.

// The request for the waiting list: the oldest pending requests first, up to 100.
// Both places send exactly these values, so the browser asks the server only once.
export const INBOX_QUERY = { status: 'pending', sort: 'createdAt', limit: 100 }

// The requests the user can decide: every pending request except their own
// (nobody decides their own leave).
export function leavesToDecide(items, ownEmployeeId) {
  const result = []
  for (const leave of items) {
    if (!leave.employee || leave.employee.id !== ownEmployeeId) {
      result.push(leave)
    }
  }
  return result
}
