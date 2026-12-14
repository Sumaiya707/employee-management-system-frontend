// One team member, opened from My Team (Department Head).
// It shows only what a head may see: the short directory row, today's attendance
// and the leave balance. The full employee record stays private to HR.
import { CalendarClockIcon, CalendarDaysIcon } from 'lucide-react'
import { Link } from 'react-router'
import { DetailList } from '@/components/DetailList'
import { DayStatusBadge } from '@/components/StatusBadges'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useSession } from '@/features/auth/useSession'
import { LeaveBalanceBars } from '@/features/leave/LeaveBalanceBars'
import { formatTime, fullName, shiftTimeText } from '@/lib/format'

//   member  a row of the team directory
//   day     the member's attendance today (a row of the daily status), if known
function MemberDetails({ member, day }) {
  const { can } = useSession()

  const emailLink = (
    <a href={'mailto:' + member.email} className="text-accent underline-offset-4 hover:underline">
      {member.email}
    </a>
  )
  const items = [{ label: 'Email', value: emailLink, wide: true }]
  if (day) {
    let shiftText = 'No shift'
    if (day.shift) {
      shiftText = day.shift.name + ' · ' + shiftTimeText(day.shift)
    }
    items.push({ label: 'Today', value: <DayStatusBadge status={day.status} /> })
    items.push({ label: 'Shift', value: shiftText })
    items.push({ label: 'Clock in', value: day.clockIn ? formatTime(day.clockIn) : null })
    items.push({ label: 'Clock out', value: day.clockOut ? formatTime(day.clockOut) : null })
  }

  let description = 'ID #' + member.employeeCode
  if (member.designation) {
    description = member.designation.name + ' · ' + description
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{fullName(member)}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <DialogBody className="flex flex-col gap-6">
        <DetailList items={items} />
        {can('leave:view') ? (
          <section>
            <h3 className="mb-3 text-sm font-medium">Leave balance this year</h3>
            <LeaveBalanceBars employeeId={member.id} />
          </section>
        ) : null}
      </DialogBody>
      <DialogFooter>
        {can('attendance:view') ? (
          <Button variant="outline" asChild>
            <Link to={'/attendance?view=records&employeeId=' + member.id}>
              <CalendarClockIcon aria-hidden="true" />
              Attendance records
            </Link>
          </Button>
        ) : null}
        {can('leave:view') ? (
          <Button variant="outline" asChild>
            <Link to={'/leave?employeeId=' + member.id}>
              <CalendarDaysIcon aria-hidden="true" />
              Leave requests
            </Link>
          </Button>
        ) : null}
      </DialogFooter>
    </>
  )
}

// member: the chosen team member; null = the dialog is closed.
export function TeamMemberDialog({ member, day, onOpenChange }) {
  return (
    <Dialog open={Boolean(member)} onOpenChange={onOpenChange}>
      <DialogContent>{member ? <MemberDetails member={member} day={day} /> : null}</DialogContent>
    </Dialog>
  )
}
