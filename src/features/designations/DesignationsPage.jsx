// Designations list (GET /api/designations). An ordinary designation belongs to one
// department and is shown as "Department — Designation"; a company-level one (no
// department, e.g. Chief Executive Officer) is shown as "Company — Designation".
// Everyone with designations:view sees the list; designations:manage (Super Admin
// and HR) shows the add, edit, status and delete buttons. The backend refuses to
// delete a designation that an employee has, and that message is shown.
import { PencilIcon, PlusIcon, PowerIcon, Trash2Icon } from 'lucide-react'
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
import { Table, TableBody, TableCell, TableCellNote, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useSession } from '@/features/auth/useSession'
import { useListDepartmentsQuery } from '@/features/departments/departmentsApi'
import { useListParams } from '@/hooks/useListParams'
import { normalizeError } from '@/lib/apiError'
import { designationLabel } from '@/lib/format'
import { DesignationFormDialog } from './DesignationFormDialog'
import { useDeleteDesignationMutation, useListDesignationsQuery, useSetDesignationStatusMutation } from './designationsApi'

const DEFAULTS = { search: '', status: '', departmentId: '', sort: 'name' }

export default function DesignationsPage() {
  const { can } = useSession()
  const canManage = can('designations:manage')
  const { params, setParam, clear } = useListParams(DEFAULTS)
  // Used as the search box key: "Clear filters" adds 1, which gives a fresh, empty box.
  const [searchResetCount, setSearchResetCount] = useState(0)
  const designations = useListDesignationsQuery({ ...params, limit: 15 })
  // All departments (active and inactive) for the department filter.
  const departments = useListDepartmentsQuery({ limit: 100, sort: 'name' })
  const [setStatus, statusState] = useSetDesignationStatusMutation()
  const [deleteDesignation, deleteState] = useDeleteDesignationMutation()

  const [formState, setFormState] = useState({ open: false, designation: null })
  const [statusTarget, setStatusTarget] = useState(null)
  // The designation waiting for the "Delete permanently?" confirmation, or null.
  const [deleteTarget, setDeleteTarget] = useState(null)

  const filtered = Boolean(params.search || params.status || params.departmentId)

  // The department filter choices: "All departments", "Company level" (designations
  // without a department), then one per department.
  const departmentChoices = [
    { value: '', label: 'All departments' },
    { value: 'company', label: 'Company level' },
  ]
  if (departments.data) {
    for (const department of departments.data.items) {
      departmentChoices.push({ value: department.id, label: department.name })
    }
  }

  function clearFilters() {
    clear(['search', 'status', 'departmentId'])
    setSearchResetCount((count) => count + 1)
  }

  // Texts of the activate / deactivate confirmation dialog.
  let dialogTitle = ''
  let dialogDescription = ''
  let dialogButtonText = ''
  if (statusTarget && statusTarget.isActive) {
    dialogTitle = 'Deactivate ' + statusTarget.name + '?'
    dialogDescription = 'Employees who already have this designation keep it, but it can no longer be given to other employees.'
    dialogButtonText = 'Deactivate'
  } else if (statusTarget) {
    dialogTitle = 'Activate ' + statusTarget.name + '?'
    dialogDescription = 'The designation can be assigned to employees again.'
    dialogButtonText = 'Activate'
  }

  async function confirmStatus() {
    try {
      const updated = await setStatus({ id: statusTarget.id, isActive: !statusTarget.isActive }).unwrap()
      if (updated.isActive) {
        toast.success('Designation activated')
      } else {
        toast.success('Designation deactivated')
      }
      setStatusTarget(null)
    } catch (error) {
      toast.error('Status not changed', { description: normalizeError(error).message })
    }
  }

  // Deletes the chosen designation. If the backend refuses (an employee has it),
  // its message is shown and nothing is deleted.
  async function confirmDelete() {
    try {
      await deleteDesignation(deleteTarget.id).unwrap()
      toast.success('Designation deleted', { description: deleteTarget.name + ' was deleted permanently.' })
      setDeleteTarget(null)
    } catch (error) {
      toast.error('Designation not deleted', { description: normalizeError(error).message })
    }
  }

  let addButton = null
  if (canManage) {
    addButton = (
      <Button onClick={() => setFormState({ open: true, designation: null })}>
        <PlusIcon aria-hidden="true" />
        New designation
      </Button>
    )
  }

  return (
    <>
      <PageHeader
        title="Designations"
        description="Official job positions. Each designation belongs to one department, or to the whole company (Company level)."
        actions={addButton}
      />
      <Card>
        <ListToolbar showClear={filtered} onClear={clearFilters}>
          <SearchBox key={searchResetCount} value={params.search} onChange={(value) => setParam('search', value)} placeholder="Search designations" label="Search designations" />
          <FilterSelect
            id="designation-department"
            label="Department"
            value={params.departmentId}
            onChange={(value) => setParam('departmentId', value)}
            options={departmentChoices}
          />
          <FilterSelect
            id="designation-status"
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

        {designations.isLoading ? <LoadingRows /> : null}
        {designations.isError ? <ErrorState error={designations.error} onRetry={designations.refetch} /> : null}
        {designations.data && designations.data.items.length === 0 && filtered ? (
          <EmptyState filtered title="No matching designations" text="Try a different search or clear the filters." />
        ) : null}
        {designations.data && designations.data.items.length === 0 && !filtered ? (
          <EmptyState title="No designations yet" text={canManage ? 'Add the first designation, then assign employees to it.' : 'Designations will appear here.'} />
        ) : null}
        {designations.data && designations.data.items.length > 0 ? (
          <div aria-busy={designations.isFetching}>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Designation</TableHead>
                  {/* Below 1024px Description and Employees move under the name. */}
                  <TableHead className="hidden lg:table-cell">Description</TableHead>
                  <TableHead className="hidden lg:table-cell">Employees</TableHead>
                  <TableHead>Status</TableHead>
                  {canManage ? (
                    <TableHead>
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  ) : null}
                </TableRow>
              </TableHeader>
              <TableBody className={designations.isFetching ? 'opacity-60' : undefined}>
                {designations.data.items.map((designation) => (
                  <TableRow key={designation.id}>
                    {/* "Department — Designation" or "Company — Designation"; the active/inactive
                        state has its own column, so only the name and level are passed. */}
                    <TableCell className="whitespace-normal font-medium lg:whitespace-nowrap">
                      {designationLabel(designation.department, { name: designation.name, isCompanyLevel: designation.isCompanyLevel })}
                      {/* Phones and tablets: employees and description. */}
                      <TableCellNote className="font-normal">{designation.employeeCount + (designation.employeeCount === 1 ? ' employee · ' : ' employees · ') + (designation.description || 'No description')}</TableCellNote>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell max-w-sm text-muted-foreground">{designation.description || '—'}</TableCell>
                    <TableCell className="hidden lg:table-cell tabular-nums">{designation.employeeCount}</TableCell>
                    <TableCell>
                      <ActiveBadge isActive={designation.isActive} />
                    </TableCell>
                    {canManage ? (
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button variant="row" size="sm" onClick={() => setFormState({ open: true, designation: designation })}>
                            <PencilIcon aria-hidden="true" />
                            <span className="sr-only lg:not-sr-only">Edit</span>
                          </Button>
                          <Button variant="row" size="sm" onClick={() => setStatusTarget(designation)}>
                            <PowerIcon aria-hidden="true" />
                            <span className="sr-only lg:not-sr-only">{designation.isActive ? 'Deactivate' : 'Activate'}</span>
                          </Button>
                          <Button variant="row-danger" size="sm" onClick={() => setDeleteTarget(designation)}>
                            <Trash2Icon aria-hidden="true" />
                            <span className="sr-only lg:not-sr-only">Delete</span>
                          </Button>
                        </div>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination meta={designations.data.meta} onPageChange={(page) => setParam('page', page)} isFetching={designations.isFetching} />
          </div>
        ) : null}
      </Card>

      <DesignationFormDialog
        open={formState.open}
        designation={formState.designation}
        onOpenChange={(open) => {
          if (!open) {
            setFormState({ open: false, designation: null })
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
        description="This cannot be undone. A designation that employees have cannot be deleted."
        confirmText="Delete"
        destructive
        isWorking={deleteState.isLoading}
        onConfirm={confirmDelete}
      />
    </>
  )
}
