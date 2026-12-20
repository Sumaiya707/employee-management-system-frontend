// "My day": the logged-in person's own clock in / clock out, today's shift and the
// lunch timer, together in ONE card. Used on the HR, Department Head and Employee
// dashboards. "@container" lets the parts sit side by side when the card is wide
// (Employee: main column) and stack when it is narrow (HR, Department Head: side column).
import { Link } from 'react-router'
import { Card } from '@/components/ui/card'
import { TodayAttendanceCard } from '@/features/attendance/TodayAttendanceCard'
import { useSession } from '@/features/auth/useSession'
import { LunchTimer } from '@/features/lunch/LunchTimer'
import { shiftTimeText } from '@/lib/format'
import { SectionCard } from './cards'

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
      <Card className="@container divide-y">
        <div className="p-5">
          <TodayAttendanceCard title="My attendance today" shift={shift} embedded />
        </div>
        <div className="px-5 py-3.5">
          <LunchTimer embedded />
        </div>
      </Card>
    )
  }

  let message = <p className="text-sm text-muted-foreground">Clocking in needs an employee record linked to your account. Please contact HR.</p>
  if (data.me.employee) {
    message = <div className="text-sm">Today's shift: {shift}</div>
  }
  return <SectionCard title="My attendance today">{message}</SectionCard>
}
