// Shifts page.
//   HR / Super Admin (organisation scope with shifts:view) see these views:
//     "Week roster"    - who works which shift this week (assign, edit)
//     "Shift types"    - the regular shifts (create, edit, activate / deactivate)
//   Employees and Department Heads use My Schedule (/schedule).
// Buttons that change something are shown only with shifts:manage; the backend
// checks every action again.
import { Navigate, useSearchParams } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { useSession } from '@/features/auth/useSession'
import { ShiftsSection } from './ShiftsSection'
import { WeekRoster } from './WeekRoster'

export default function ShiftsPage() {
  const { can, scope } = useSession()
  const [searchParams] = useSearchParams()
  const canManage = can('shifts:manage')

  if (scope !== 'all' || !can('shifts:view')) {
    return <Navigate to="/schedule" replace />
  }

  // The view is in the address bar (?view=week) and chosen from the sidebar,
  // so reloading keeps it.
  const tabOptions = [
    { value: 'week', label: 'Week roster' },
    { value: 'types', label: 'Shift types' },
  ]
  let tab = 'week'
  for (const option of tabOptions) {
    if (option.value === searchParams.get('view')) {
      tab = option.value
    }
  }

  return (
    <>
      <PageHeader title="Shifts" description="Who works when, and the shifts they can be given." />
      {tab === 'week' ? <WeekRoster canManage={canManage} /> : null}
      {tab === 'types' ? <ShiftsSection canManage={canManage} /> : null}
    </>
  )
}
