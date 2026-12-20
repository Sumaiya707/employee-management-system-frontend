// Team Roster: the week roster of a Department Head's team. Read-only: assigning
// and changing shifts needs shifts:manage (HR and the Super Admin).
import { Navigate } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { useSession } from '@/features/auth/useSession'
import { WeekRoster } from './WeekRoster'

export default function TeamRosterPage() {
  const { scope } = useSession()
  // Everyone else has the roster on the Shifts page.
  if (scope !== 'department') {
    return <Navigate to="/shifts" replace />
  }
  return (
    <>
      <PageHeader title="Team Roster" description="The shifts of your department. HR assigns and changes them." />
      <WeekRoster canManage={false} />
    </>
  )
}
