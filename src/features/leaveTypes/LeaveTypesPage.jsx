// Main purpose: Manage leave types with search, filters, and create, edit, status, and delete actions.
// Leave types list (GET /api/leave-types). Only the Super Admin can open this
// page (RequireSuperAdmin in src/routes/router.jsx), so every action is shown.
// Delete is shown for every leave type (active or inactive). The backend refuses
// to delete a leave type that any leave request uses, and that message is shown.
import { PencilIcon, PlusIcon, PowerIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/ListToolbar'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { ActiveBadge } from '@/components/StatusBadges'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useListParams } from '@/hooks/useListParams'
import { normalizeError } from '@/lib/apiError'
import { allowanceText, paidText } from '@/lib/format'
import { LeaveTypeFormDialog } from './LeaveTypeFormDialog'
import { useDeleteLeaveTypeMutation, useListLeaveTypesQuery, useSetLeaveTypeStatusMutation } from './leaveTypesApi'

const DEFAULTS = { search: '', status: '', sort: 'name' }

// One leave type: its name and description, and the rule in one line.
function LeaveTypeRow({ leaveType, onEdit, onStatus, onDelete }) {
  return (
    <li className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-4 sm:px-5">
      <div className="min-w-0 flex-1 basis-56">
        <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
          {leaveType.name}
          <Badge variant={leaveType.isPaid ? 'success' : 'neutral'}>{paidText(leaveType.isPaid)}</Badge>
          {leaveType.isActive ? null : <ActiveBadge isActive={false} />}
        </p>
        {leaveType.description ? <p className="mt-0.5 text-[13px] text-muted-foreground">{leaveType.description}</p> : null}
      </div>
      <div className="w-48 text-sm">
        <p>{allowanceText(leaveType)}</p>
        <p className="text-[13px] text-muted-foreground">{leaveType.requestCount + (leaveType.requestCount === 1 ? ' request' : ' requests') + ' so far'}</p>
      </div>
      <div className="flex justify-end gap-1 lg:w-72">
        <Button variant="row" size="icon-sm" className="px-0" onClick={onEdit} aria-label={'Edit ' + leaveType.name} title="Edit">
          <PencilIcon aria-hidden="true" />
        </Button>
        <Button
          variant="row"
          size="icon-sm"
          className="px-0"
          onClick={onStatus}
          aria-label={(leaveType.isActive ? 'Deactivate ' : 'Activate ') + leaveType.name}
          title={leaveType.isActive ? 'Deactivate' : 'Activate'}
        >
          <PowerIcon aria-hidden="true" />
        </Button>
        <Button variant="row-danger" size="icon-sm" className="px-0" onClick={onDelete} aria-label={'Delete ' + leaveType.name} title="Delete">
          <Trash2Icon aria-hidden="true" />
        </Button>
      </div>
    </li>
  )
}

// Page for the Super Admin to manage all leave types.
export default function LeaveTypesPage() {
  const { params, setParam, clear } = useListParams(DEFAULTS)
  // Used as the search box key: "Clear filters" adds 1, which gives a fresh, empty box.
  const [searchResetCount, setSearchResetCount] = useState(0)
  const leaveTypes = useListLeaveTypesQuery({ ...params, limit: 15 })
  const [setStatus, statusState] = useSetLeaveTypeStatusMutation()
  const [deleteLeaveType, deleteState] = useDeleteLeaveTypeMutation()

  // State for the create/edit dialog and the activate/deactivate confirmation.
  const [formState, setFormState] = useState({ open: false, leaveType: null })
  const [statusTarget, setStatusTarget] = useState(null)
  // The leave type waiting for the "Delete permanently?" confirmation, or null.
  const [deleteTarget, setDeleteTarget] = useState(null)

  const filtered = Boolean(params.search || params.status)

  // Remove the search and status filters, then reset the search box.
  function clearFilters() {
    clear(['search', 'status'])
    setSearchResetCount((count) => count + 1)
  }

  // Texts of the activate / deactivate confirmation dialog.
  let dialogTitle = ''
  let dialogDescription = ''
  let dialogButtonText = ''
  if (statusTarget && statusTarget.isActive) {
    dialogTitle = 'Deactivate ' + statusTarget.name + '?'
    dialogDescription = 'Employees can no longer choose it for new requests. Existing requests keep it.'
    dialogButtonText = 'Deactivate'
  } else if (statusTarget) {
    dialogTitle = 'Activate ' + statusTarget.name + '?'
    dialogDescription = 'Employees can choose it for new leave requests again.'
    dialogButtonText = 'Activate'
  }

  // Activate or deactivate the chosen leave type.
  async function confirmStatus() {
    try {
      const updated = await setStatus({ id: statusTarget.id, isActive: !statusTarget.isActive }).unwrap()
      if (updated.isActive) {
        toast.success('Leave type activated')
      } else {
        toast.success('Leave type deactivated')
      }
      setStatusTarget(null)
    } catch (error) {
      toast.error('Status not changed', { description: normalizeError(error).message })
    }
  }

  // Deletes the chosen leave type. If the backend refuses (for example because a
  // leave request uses it), its message is shown and nothing is deleted.
  async function confirmDelete() {
    try {
      await deleteLeaveType(deleteTarget.id).unwrap()
      toast.success('Leave type deleted', { description: deleteTarget.name + ' was deleted permanently.' })
      setDeleteTarget(null)
    } catch (error) {
      toast.error('Leave type not deleted', { description: normalizeError(error).message })
    }
  }

  // Button that opens the form dialog for a new leave type.
  const addButton = (
    <Button onClick={() => setFormState({ open: true, leaveType: null })}>
      <PlusIcon aria-hidden="true" />
      New leave type
    </Button>
  )

  return (
    <>
      <PageHeader title="Leave Types" description="The kinds of leave employees can request, with their payment type and allowance." actions={addButton} />
      <Card>
        <ListToolbar showClear={filtered} onClear={clearFilters}>
          <SearchBox key={searchResetCount} value={params.search} onChange={(value) => setParam('search', value)} placeholder="Search leave types" label="Search leave types" />
          <FilterSelect
            id="leave-type-status"
            label="Status"
            value={params.status}
            onChange={(value) => setParam('status', value)}
            options={[
              { value: '', label: 'All statuses' },
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
          />
        </ListToolbar>

        {leaveTypes.isLoading ? <LoadingRows /> : null}
        {leaveTypes.isError ? <ErrorState error={leaveTypes.error} onRetry={leaveTypes.refetch} /> : null}
        {leaveTypes.data && leaveTypes.data.items.length === 0 && filtered ? (
          <EmptyState filtered title="No matching leave types" text="Try a different search or clear the filters." />
        ) : null}
        {leaveTypes.data && leaveTypes.data.items.length === 0 && !filtered ? (
          <EmptyState title="No leave types yet" text="Add the leave types your company offers. Employees can request leave only after that." />
        ) : null}
        {leaveTypes.data && leaveTypes.data.items.length > 0 ? (
          <div aria-busy={leaveTypes.isFetching}>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-border bg-muted px-4 py-2.5 text-xs font-bold tracking-[0.06em] text-foreground uppercase sm:px-5">
              <span className="min-w-0 flex-1 basis-56">Leave type</span>
              <span className="w-48">Allowance</span>
              <span className="flex justify-end lg:w-72">Action</span>
            </div>
            <ul className={leaveTypes.isFetching ? 'divide-y opacity-60' : 'divide-y'}>
              {leaveTypes.data.items.map((leaveType) => (
                <LeaveTypeRow
                  key={leaveType.id}
                  leaveType={leaveType}
                  onEdit={() => setFormState({ open: true, leaveType: leaveType })}
                  onStatus={() => setStatusTarget(leaveType)}
                  onDelete={() => setDeleteTarget(leaveType)}
                />
              ))}
            </ul>
            <Pagination meta={leaveTypes.data.meta} onPageChange={(page) => setParam('page', page)} isFetching={leaveTypes.isFetching} />
          </div>
        ) : null}
      </Card>

      {/* Dialogs for creating/editing, changing status, and deleting a leave type. */}
      <LeaveTypeFormDialog
        open={formState.open}
        leaveType={formState.leaveType}
        onOpenChange={(open) => {
          if (!open) {
            setFormState({ open: false, leaveType: null })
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
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null)
          }
        }}
        title={deleteTarget ? 'Delete ' + deleteTarget.name + ' permanently?' : ''}
        description="This cannot be undone. A leave type that existing leave requests use cannot be deleted; you can deactivate it instead."
        confirmText="Delete"
        destructive
        isWorking={deleteState.isLoading}
        onConfirm={confirmDelete}
      />
    </>
  )
}
