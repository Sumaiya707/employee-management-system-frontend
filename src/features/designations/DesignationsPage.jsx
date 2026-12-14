// Designations list (GET /api/designations). An ordinary designation belongs to one
// department; a company-level one (e.g. Chief Executive Officer) belongs to none.
// The list is grouped by department, with the head of each department.
// Everyone with designations:view sees the list; designations:manage (Super Admin
// and HR) shows the add, edit, status and delete buttons. The backend refuses to
// delete a designation that an employee has, and that message is shown.
import { PencilIcon, PlusIcon, PowerIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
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
import { useListDepartmentsQuery } from '@/features/departments/departmentsApi'
import { useListParams } from '@/hooks/useListParams'
import { normalizeError } from '@/lib/apiError'
import { fullName } from '@/lib/format'
import { DesignationFormDialog } from './DesignationFormDialog'
import { useDeleteDesignationMutation, useListDesignationsQuery, useSetDesignationStatusMutation } from './designationsApi'

const DEFAULTS = { search: '', status: '', departmentId: '', sort: 'name' }

// Puts the designations into one group per department, company level first:
// [{ key, department, designations }]. The backend sends them sorted by name.
function groupByDepartment(designations) {
  const groups = []
  for (const designation of designations) {
    let key = 'company'
    if (designation.department) {
      key = designation.department.id
    }
    let group = groups.find((one) => one.key === key)
    if (!group) {
      group = { key: key, department: designation.department, designations: [] }
      groups.push(group)
    }
    group.designations.push(designation)
  }
  groups.sort((a, b) => {
    if (a.key === 'company') return -1
    if (b.key === 'company') return 1
    return a.department.name.localeCompare(b.department.name)
  })
  return groups
}

// The heading of one group: the department (opens it) and who leads it.
//   head  the Department Head, null when there is none, undefined when not known
function GroupHeading({ department, head }) {
  if (!department) {
    return (
      <div className="bg-muted/40 px-4 py-2.5 sm:px-5">
        <h2 className="text-sm font-semibold">Company level</h2>
        <p className="text-[13px] text-muted-foreground">Positions that belong to no department</p>
      </div>
    )
  }
  let headText = ''
  if (head) {
    headText = 'Department Head: ' + fullName(head)
  } else if (head === null) {
    headText = 'No Department Head assigned'
  }
  return (
    <div className="bg-muted/40 px-4 py-2.5 sm:px-5">
      <h2 className="text-sm font-semibold">
        <Link to={'/departments?department=' + department.id} className="hover:underline">
          {department.name}
        </Link>
      </h2>
      {headText ? <p className="text-[13px] text-muted-foreground">{headText}</p> : null}
    </div>
  )
}

// One designation with the number of people who have it.
function DesignationRow({ designation, canManage, onEdit, onStatus, onDelete }) {
  let countText = 'No employees'
  if (designation.employeeCount === 1) {
    countText = '1 employee'
  } else if (designation.employeeCount > 1) {
    countText = designation.employeeCount + ' employees'
  }

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 sm:px-5">
      <div className="min-w-0 flex-1 basis-48">
        <p className="flex flex-wrap items-center gap-x-2 text-sm font-medium">
          {designation.name}
          {designation.isActive ? null : <ActiveBadge isActive={false} />}
        </p>
        {designation.description ? <p className="text-[13px] text-muted-foreground">{designation.description}</p> : null}
      </div>
      <span className="w-28 text-[13px] text-muted-foreground">
        {designation.employeeCount > 0 ? (
          <Link to={'/employees?designationId=' + designation.id} className="text-accent underline-offset-4 hover:underline">
            {countText}
          </Link>
        ) : (
          countText
        )}
      </span>
      {canManage ? (
        <div className="flex justify-end gap-1 lg:w-72">
          <Button variant="row" size="sm" onClick={onEdit}>
            <PencilIcon aria-hidden="true" />
            <span className="sr-only lg:not-sr-only">Edit</span>
          </Button>
          <Button variant="row" size="sm" onClick={onStatus}>
            <PowerIcon aria-hidden="true" />
            <span className="sr-only lg:not-sr-only">{designation.isActive ? 'Deactivate' : 'Activate'}</span>
          </Button>
          <Button variant="row-danger" size="sm" onClick={onDelete}>
            <Trash2Icon aria-hidden="true" />
            <span className="sr-only lg:not-sr-only">Delete</span>
          </Button>
        </div>
      ) : null}
    </li>
  )
}

export default function DesignationsPage() {
  const { can } = useSession()
  const canManage = can('designations:manage')
  const { params, setParam, clear } = useListParams(DEFAULTS)
  // Used as the search box key: "Clear filters" adds 1, which gives a fresh, empty box.
  const [searchResetCount, setSearchResetCount] = useState(0)
  const designations = useListDesignationsQuery({ ...params, limit: 100 })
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

  // The head of a department (undefined while the departments are not loaded).
  function findHead(department) {
    if (!department || !departments.data) {
      return undefined
    }
    const found = departments.data.items.find((item) => item.id === department.id)
    return found ? found.head : undefined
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
        description="The job positions of each department."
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
            <div className={designations.isFetching ? 'divide-y opacity-60' : 'divide-y'}>
              {groupByDepartment(designations.data.items).map((group) => (
                <section key={group.key}>
                  <GroupHeading department={group.department} head={findHead(group.department)} />
                  <ul className="divide-y border-t">
                    {group.designations.map((designation) => (
                      <DesignationRow
                        key={designation.id}
                        designation={designation}
                        canManage={canManage}
                        onEdit={() => setFormState({ open: true, designation: designation })}
                        onStatus={() => setStatusTarget(designation)}
                        onDelete={() => setDeleteTarget(designation)}
                      />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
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
