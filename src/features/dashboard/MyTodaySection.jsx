// "My workday": the logged-in person's own clock in / clock out and today's
// shift, in one card. Used on the HR and personal dashboards; it follows the
// Employee Dashboard's "My workday" card: deep-teal status band.
import { Link } from 'react-router'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { TodayAttendanceCard } from '@/features/attendance/TodayAttendanceCard'
import { useSession } from '@/features/auth/useSession'
import { shiftTimeText } from '@/lib/format'

export function MyTodaySection({ data }) {
  const { can } = useSession()

  let shiftText = 'No shift today'
  if (data.me.todayShift) {
    shiftText = data.me.todayShift.name + ' · ' + shiftTimeText(data.me.todayShift)
  }
  // "Roster" link only for users who may open the roster.
  const shift = (
    <span className="flex flex-wrap items-center gap-x-2">
      {shiftText}
      {can('roster:view') ? (
        <Link to="/shifts" className="text-accent underline-offset-4 hover:underline">
          Roster
        </Link>
      ) : null}
    </span>
  )

  // Clocking in needs an employee record.
  if (can('attendance:clock') && data.me.employee) {
    return (
      <Card className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TodayAttendanceCard title="My workday" shift={shift} variant="workday" />
      </Card>
    )
  }

  let message = (
    <p className="text-sm text-muted-foreground">Clocking in needs an employee record linked to your account. Please contact HR.</p>
  )
  if (data.me.employee) {
    message = <div className="text-sm">Today's shift: {shift}</div>
  }
  return (
    <Card className="flex min-w-0 flex-1 flex-col">
      <CardHeader>
        <div className="min-w-0">
          <CardTitle>My workday</CardTitle>
          <CardDescription>Today's attendance</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">{message}</CardContent>
    </Card>
  )
}
