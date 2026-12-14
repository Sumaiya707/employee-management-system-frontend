// Shifts page.
//   HR / Super Admin (organisation scope with shifts:view) see these views:
//     "Week roster"    - who works which shift this week (assign, edit)
//     "Roster entries" - every entry with its date range (also delete, history)
//     "Shift types"    - the regular shifts (create, edit, activate / deactivate)
//     "My roster"      - only with their own employee record
//   Employees and Department Heads see only "My Roster": their own entries,
//   read-only. A head's team is on Team Roster (TeamRosterPage.jsx).
// Buttons that change something are shown only with shifts:manage; the backend
// checks every action again.
import { useSearchParams } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { LoadingBlock } from '@/components/QueryState'
import { SegmentedTabs } from '@/components/ui/tabs'
import { useSession } from '@/features/auth/useSession'
import { useOwnEmployee } from '@/features/profile/useOwnEmployee'
import { RosterEntries } from './RosterEntries'
import { ShiftsSection } from './ShiftsSection'
import { WeekRoster } from './WeekRoster'

export default function ShiftsPage() {
  const { can, scope } = useSession()
  const own = useOwnEmployee()
  const [searchParams, setSearchParams] = useSearchParams()
  const canManage = can('shifts:manage')

  let ownEmployeeId = null
  if (own.employee) {
    ownEmployeeId = own.employee.id
  }

  // Anyone without the shift list: only their own roster.
  if (scope !== 'all' || !can('shifts:view')) {
    // The backend also sends the team's entries to a Department Head, so the
    // own id must be known first.
    const isReady = scope === 'self' || ownEmployeeId !== null
    return (
      <>
        <PageHeader title="My Roster" description="Your assigned shifts and their date ranges." />
        {isReady ? <RosterEntries organisation={false} canManage={false} onlyEmployeeId={ownEmployeeId} /> : null}
        {!isReady && own.isLoading ? <LoadingBlock /> : null}
      </>
    )
  }

  // The view is in the address bar (?view=entries), so reloading keeps it.
  const tabOptions = [
    { value: 'week', label: 'Week roster' },
    { value: 'entries', label: 'Roster entries' },
    { value: 'types', label: 'Shift types' },
  ]
  if (ownEmployeeId !== null) {
    tabOptions.push({ value: 'mine', label: 'My roster' })
  }
  let tab = 'week'
  for (const option of tabOptions) {
    if (option.value === searchParams.get('view')) {
      tab = option.value
    }
  }

  return (
    <>
      <PageHeader title="Shifts" description="Who works when, and the shifts they can be given." />
      <SegmentedTabs label="Shifts view" options={tabOptions} value={tab} onChange={(value) => setSearchParams({ view: value }, { replace: true })} className="mb-4" />
      {tab === 'week' ? <WeekRoster canManage={canManage} /> : null}
      {tab === 'entries' ? <RosterEntries organisation={true} canManage={canManage} /> : null}
      {tab === 'types' ? <ShiftsSection canManage={canManage} /> : null}
      {tab === 'mine' ? <RosterEntries organisation={false} canManage={false} onlyEmployeeId={ownEmployeeId} /> : null}
    </>
  )
}
