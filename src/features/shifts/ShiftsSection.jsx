import { PencilIcon, PlusIcon, PowerIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/ListToolbar'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { ActiveBadge } from '@/components/StatusBadges'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { normalizeError } from '@/lib/apiError'
import { ShiftFormDialog } from './ShiftFormDialog'
import { HoursBar, WorkingDays } from './ShiftVisuals'
import { useListShiftsQuery, useSetShiftStatusMutation } from './shiftsApi'

// The "Shifts" tab: every regular shift, with its times, days and grace period.
export function ShiftsSection({ canManage }) {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  // Part of a shift name; upper or lower case does not matter.
  const [search, setSearch] = useState('')
  // Used as the search box key: "Clear filters" adds 1, which gives a fresh, empty box.
  const [searchResetCount, setSearchResetCount] = useState(0)
  const shifts = useListShiftsQuery({ page: page, limit: 15, status: status, search: search })
  const [setShiftStatus, statusState] = useSetShiftStatusMutation()
  const [formState, setFormState] = useState({ open: false, shift: null })
  const [statusTarget, setStatusTarget] = useState(null)

  // Texts of the activate / deactivate confirmation dialog.
  let dialogTitle = ''
  let dialogDescription = ''
  let dialogButtonText = ''
  if (statusTarget && statusTarget.isActive) {
    dialogTitle = 'Deactivate ' + statusTarget.name + '?'
    dialogDescription = 'An inactive shift cannot be chosen for new roster entries. A shift that is assigned now or in the future cannot be deactivated.'
    dialogButtonText = 'Deactivate'
  } else if (statusTarget) {
    dialogTitle = 'Activate ' + statusTarget.name + '?'
    dialogDescription = 'The shift can be assigned in the roster again.'
    dialogButtonText = 'Activate'
  }

  async function confirmStatus() {
    try {
      const updated = await setShiftStatus({ id: statusTarget.id, isActive: !statusTarget.isActive }).unwrap()
      if (updated.isActive) {
        toast.success('Shift activated')
      } else {
        toast.success('Shift deactivated')
      }
      setStatusTarget(null)
    } catch (error) {
      toast.error('Status not changed', { description: normalizeError(error).message })
    }
  }

  const filtered = Boolean(status || search)

  function clearFilters() {
    setStatus('')
    setSearch('')
    setSearchResetCount((count) => count + 1)
    setPage(1)
  }

  return (
    <Card>
      <ListToolbar showClear={filtered} onClear={clearFilters}>
        <SearchBox
          key={searchResetCount}
          value={search}
          onChange={(value) => {
            setSearch(value)
            setPage(1)
          }}
          placeholder="Search shift name"
          label="Search shifts"
        />
        <FilterSelect
          id="shift-status"
          label="Status"
          value={status}
          onChange={(value) => {
            setStatus(value)
            setPage(1)
          }}
          options={[
            { value: '', label: 'All statuses' },
            { value: 'active', label: 'Active' },
            { value: 'inactive', label: 'Inactive' },
          ]}
        />
        {canManage ? (
          <Button className="col-span-2 sm:ml-auto" onClick={() => setFormState({ open: true, shift: null })}>
            <PlusIcon aria-hidden="true" />
            New shift
          </Button>
        ) : null}
      </ListToolbar>

      {shifts.isLoading ? <LoadingRows /> : null}
      {shifts.isError ? <ErrorState error={shifts.error} onRetry={shifts.refetch} /> : null}
      {shifts.data && shifts.data.items.length === 0 ? (
        search ? (
          <EmptyState filtered title="No matching shifts" text="Try a different search or clear the filters." />
        ) : (
          <EmptyState filtered={Boolean(status)} title="No shifts" text={canManage ? 'Add the first shift, then assign it in the roster.' : 'Shifts will appear here.'} />
        )
      ) : null}
      {shifts.data && shifts.data.items.length > 0 ? (
        <div aria-busy={shifts.isFetching}>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-border bg-muted px-4 py-2.5 text-xs font-bold tracking-[0.06em] text-foreground uppercase sm:px-5 xl:hidden">
            <span>Shift</span>
            <span>Hours</span>
            <span>Working days</span>
            {canManage ? <span>Action</span> : null}
          </div>
          <div className="hidden gap-x-8 border-b border-border bg-muted px-4 py-2.5 text-xs font-bold tracking-[0.06em] text-foreground uppercase sm:px-5 xl:grid xl:grid-cols-[minmax(0,1fr)_14rem_auto_13rem] xl:items-center">
            <span>Shift</span>
            <span>Hours</span>
            <span>Working days</span>
            {canManage ? <span className="text-right">Action</span> : <span />}
          </div>
          <ul className={shifts.isFetching ? 'divide-y opacity-60' : 'divide-y'}>
            {shifts.data.items.map((shift) => (
              <li key={shift.id} className="grid gap-x-8 gap-y-3 px-4 py-4 sm:px-5 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_14rem_auto_13rem] xl:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{shift.name}</span>
                    <ActiveBadge isActive={shift.isActive} />
                  </div>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">
                    {'Grace period ' + shift.graceMinutes + ' min · ' + shift.activeAssignmentCount + ' assigned now or later'}
                  </p>
                </div>
                <HoursBar shift={shift} />
                <WorkingDays days={shift.workingDays} />
                {canManage ? (
                  <div className="-ml-2 flex gap-1 xl:ml-0 xl:justify-end">
                    <Button variant="row" size="icon-sm" className="px-0" onClick={() => setFormState({ open: true, shift: shift })} aria-label={'Edit ' + shift.name} title="Edit">
                      <PencilIcon aria-hidden="true" />
                    </Button>
                    <Button
                      variant="row"
                      size="icon-sm"
                      className="px-0"
                      onClick={() => setStatusTarget(shift)}
                      aria-label={(shift.isActive ? 'Deactivate ' : 'Activate ') + shift.name}
                      title={shift.isActive ? 'Deactivate' : 'Activate'}
                    >
                      <PowerIcon aria-hidden="true" />
                    </Button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
          <Pagination meta={shifts.data.meta} onPageChange={setPage} isFetching={shifts.isFetching} />
        </div>
      ) : null}

      <ShiftFormDialog
        open={formState.open}
        shift={formState.shift}
        onOpenChange={(open) => {
          if (!open) {
            setFormState({ open: false, shift: null })
          }
        }}
      />
      <ConfirmDialog
        open={Boolean(statusTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setStatusTarget(null)
          }
        }}
        title={dialogTitle}
        description={dialogDescription}
        confirmText={dialogButtonText}
        destructive={Boolean(statusTarget && statusTarget.isActive)}
        isWorking={statusState.isLoading}
        onConfirm={confirmStatus}
      />
    </Card>
  )
}
