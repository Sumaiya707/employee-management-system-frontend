// Main purpose: departments page with a list on the left and details on the right.
// Departments (GET /api/departments): the list on the left, and the chosen
// department on the right with its head and employees (DepartmentDetails.jsx).
// departments:manage (Super Admin and HR) shows the add, edit, status, head and
// delete buttons. The backend refuses to delete a department that an employee
// or a designation still uses, and that message is shown.
import { ChevronRightIcon, PlusIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/ListToolbar'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { ActiveBadge } from '@/components/StatusBadges'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useSession } from '@/features/auth/useSession'
import { useListParams } from '@/hooks/useListParams'
import { normalizeError } from '@/lib/apiError'
import { fullName } from '@/lib/format'
import { cn } from '@/lib/utils'
import { DepartmentDetails } from './DepartmentDetails'
import { DepartmentFormDialog } from './DepartmentFormDialog'
import { DepartmentHeadDialog } from './DepartmentHeadDialog'
import { useDeleteDepartmentMutation, useGetDepartmentQuery, useListDepartmentsQuery, useSetDepartmentStatusMutation } from './departmentsApi'

// Default filters when the address bar has none.
const DEFAULTS = { search: '', status: '', department: '', sort: 'name' }

// One department in the list on the left.
function DepartmentRow({ department, isSelected, onSelect }) {
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        aria-current={isSelected ? 'true' : undefined}
        className={cn(
          'flex w-full items-center gap-3 border-l-2 border-l-transparent px-4 py-3 text-left transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset',
          isSelected && 'lg:border-l-accent lg:bg-muted',
        )}
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{department.name}</span>
          <span className="block truncate text-[13px] text-muted-foreground">
            {department.head ? 'Head: ' + fullName(department.head) : 'No Department Head assigned'}
          </span>
        </span>
        <span className="flex w-16 shrink-0 justify-end">{department.isActive ? null : <ActiveBadge isActive={false} />}</span>
        <span className="flex w-12 shrink-0 justify-end">
          <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </span>
      </button>
    </li>
  )
}

export default function DepartmentsPage() {
  const { can } = useSession()
  const canManage = can('departments:manage')
  const { params, clear, setSearchParams } = useListParams(DEFAULTS)
  // The chosen department's id from the address bar (?department=<id>), or null.
  const chosenId = params.department || null
  // Used as the search box key: "Clear filters" adds 1, which gives a fresh, empty box.
  const [searchResetCount, setSearchResetCount] = useState(0)
  // Loads the department list and the chosen department details.
  const departments = useListDepartmentsQuery({ search: params.search, status: params.status, sort: params.sort, page: params.page, limit: 15 })
  const chosen = useGetDepartmentQuery(chosenId, { skip: chosenId === null })
  const [setStatus, statusState] = useSetDepartmentStatusMutation()
  const [deleteDepartment, deleteState] = useDeleteDepartmentMutation()

  // Dialog state: the form, status confirmation, delete confirmation and head dialog.
  const [formState, setFormState] = useState({ open: false, department: null })
  const [statusTarget, setStatusTarget] = useState(null)
  // The department waiting for the "Delete permanently?" confirmation, or null.
  const [deleteTarget, setDeleteTarget] = useState(null)
  // The department whose head is being set, or null.
  const [headTarget, setHeadTarget] = useState(null)

  const filtered = Boolean(params.search || params.status)

  // Changes the address bar. An empty value is removed from it.
  function changeAddress(values) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const [key, value] of Object.entries(values)) {
          if (value === '') {
            next.delete(key)
          } else {
            next.set(key, String(value))
          }
        }
        return next
      },
      { replace: true },
    )
  }

  // Opens a department ('' = back to the list).
  function choose(departmentId) {
    changeAddress({ department: departmentId })
  }

  // A new search, status or page shows its own first department.
  function setFilter(key, value) {
    changeAddress({ page: '', department: '', [key]: value })
  }

  // Clears the search and status filters and resets the search box.
  function clearFilters() {
    clear(['search', 'status', 'department'])
    setSearchResetCount((count) => count + 1)
  }

  // Texts of the activate / deactivate confirmation dialog.
  let dialogTitle = ''
  let dialogDescription = ''
  let dialogButtonText = ''
  if (statusTarget && statusTarget.isActive) {
    dialogTitle = 'Deactivate ' + statusTarget.name + '?'
    dialogDescription = 'Employees who already have this department keep it, but it can no longer be given to other employees.'
    dialogButtonText = 'Deactivate'
  } else if (statusTarget) {
    dialogTitle = 'Activate ' + statusTarget.name + '?'
    dialogDescription = 'The department can be assigned to employees again.'
    dialogButtonText = 'Activate'
  }

  // Activates or deactivates the chosen department.
  async function confirmStatus() {
    try {
      const updated = await setStatus({ id: statusTarget.id, isActive: !statusTarget.isActive }).unwrap()
      if (updated.isActive) {
        toast.success('Department activated')
      } else {
        toast.success('Department deactivated')
      }
      setStatusTarget(null)
    } catch (error) {
      toast.error('Status not changed', { description: normalizeError(error).message })
    }
  }

  // Deletes the chosen department. If the backend refuses (an employee or a
  // designation still uses it), its message is shown and nothing is deleted.
  async function confirmDelete() {
    try {
      await deleteDepartment(deleteTarget.id).unwrap()
      choose('')
      toast.success('Department deleted', { description: deleteTarget.name + ' was deleted permanently.' })
      setDeleteTarget(null)
    } catch (error) {
      toast.error('Department not deleted', { description: normalizeError(error).message })
    }
  }

  // "New department" button is shown only to users who can manage departments.
  let addButton = null
  if (canManage) {
    addButton = (
      <Button onClick={() => setFormState({ open: true, department: null })}>
        <PlusIcon aria-hidden="true" />
        New department
      </Button>
    )
  }

  // The department on the right: the chosen one, or the first of the list.
  let selected = null
  if (departments.data && departments.data.items.length > 0) {
    selected = departments.data.items[0]
    for (const department of departments.data.items) {
      if (department.id === chosenId) {
        selected = department
      }
    }
  }
  // A link can open a department that is on another page of the list.
  if (chosenId !== null && chosen.data && chosen.data.id === chosenId) {
    selected = chosen.data
  }

  return (
    <>
      <PageHeader title="Departments" description="Each department, who leads it and who works in it." actions={addButton} />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <Card className={cn('min-w-0', chosenId !== null && 'hidden lg:block')}>
        {/* Search and status filters. */}
        <ListToolbar showClear={filtered} onClear={clearFilters}>
          <SearchBox key={searchResetCount} value={params.search} onChange={(value) => setFilter('search', value)} placeholder="Search departments" label="Search departments" />
          <FilterSelect
            id="department-status"
            label="Status"
            value={params.status}
            onChange={(value) => setFilter('status', value)}
            options={[
              { value: '', label: 'All statuses' },
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
          />
        </ListToolbar>

        {/* Loading, error, empty and list states. */}
        {departments.isLoading ? <LoadingRows /> : null}
        {departments.isError ? <ErrorState error={departments.error} onRetry={departments.refetch} /> : null}
        {departments.data && departments.data.items.length === 0 && filtered ? (
          <EmptyState filtered title="No matching departments" text="Try a different search or clear the filters." />
        ) : null}
        {departments.data && departments.data.items.length === 0 && !filtered ? (
          <EmptyState title="No departments yet" text={canManage ? 'Add the first department, then assign employees to it.' : 'Departments will appear here.'} />
        ) : null}
        {departments.data && departments.data.items.length > 0 ? (
          <div aria-busy={departments.isFetching}>
            <div className="flex items-center gap-3 border-b border-border bg-muted px-4 py-2.5 text-xs font-bold tracking-[0.06em] text-foreground uppercase">
              <span className="min-w-0 flex-1">Department</span>
              <span className="w-16 shrink-0 text-right">Status</span>
              <span className="w-12 shrink-0 text-right">Action</span>
            </div>
            <ul className={departments.isFetching ? 'divide-y opacity-60' : 'divide-y'}>
              {departments.data.items.map((department) => (
                <DepartmentRow
                  key={department.id}
                  department={department}
                  isSelected={selected !== null && selected.id === department.id}
                  onSelect={() => choose(department.id)}
                />
              ))}
            </ul>
            {departments.data.meta.totalPages > 1 ? <Pagination meta={departments.data.meta} onPageChange={(page) => setFilter('page', page)} isFetching={departments.isFetching} /> : null}
          </div>
        ) : null}
        </Card>

        {/* Phones and tablets: shown instead of the list, after a department is chosen. */}
        {selected ? (
          <div className={cn('min-w-0 lg:block', chosenId === null && 'hidden')}>
            <DepartmentDetails
              key={selected.id}
              department={selected}
              canManage={canManage}
              onBack={() => choose('')}
              onEdit={() => setFormState({ open: true, department: selected })}
              onSetHead={() => setHeadTarget(selected)}
              onStatus={() => setStatusTarget(selected)}
              onDelete={() => setDeleteTarget(selected)}
            />
          </div>
        ) : null}
      </div>

      {/* Dialogs for creating/editing, setting the head, status and deletion. */}
      <DepartmentFormDialog
        open={formState.open}
        department={formState.department}
        onOpenChange={(open) => {
          if (!open) {
            setFormState({ open: false, department: null })
          }
        }}
      />
      <DepartmentHeadDialog
        department={headTarget}
        onOpenChange={(open) => {
          if (!open) {
            setHeadTarget(null)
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
        description="This cannot be undone. A department that employees or designations still use cannot be deleted."
        confirmText="Delete"
        destructive
        isWorking={deleteState.isLoading}
        onConfirm={confirmDelete}
      />
    </>
  )
}
