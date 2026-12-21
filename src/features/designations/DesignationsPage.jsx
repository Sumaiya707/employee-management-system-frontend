// Designations list (GET /api/designations). An ordinary designation belongs to one
// department; a company-level one (e.g. Chief Executive Officer) belongs to none.
// The list is a table with one block of rows per department (the department cell
// spans its rows), and every row shows how many employees have that designation.
// Everyone with designations:view sees the list; designations:manage (Super Admin
// and HR) shows the add, edit, status and delete buttons. The backend refuses to
// delete a designation that an employee has, and that message is shown.
import { Building2Icon, PencilIcon, PlusIcon, PowerIcon, Trash2Icon, UsersIcon, UserXIcon } from 'lucide-react'
import { Fragment, useState } from 'react'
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useSession } from '@/features/auth/useSession'
import { useListDepartmentsQuery } from '@/features/departments/departmentsApi'
import { useListParams } from '@/hooks/useListParams'
import { normalizeError } from '@/lib/apiError'
import { fullName } from '@/lib/format'
import { cn } from '@/lib/utils'
import { DesignationFormDialog } from './DesignationFormDialog'
import { useDeleteDesignationMutation, useListDesignationsQuery, useSetDesignationStatusMutation } from './designationsApi'

const DEFAULTS = { search: '', status: '', departmentId: '', sort: 'name' }

// The colours of a department block: a coloured edge on the left, a light tint
// behind it and a dot next to its name. A department gets one of the three tones
// from a hash of its id, so it keeps the same colour from visit to visit, which
// makes the blocks easy to tell apart. Company-level positions are always amber.
const DEPARTMENT_TONES = [
  { edge: 'border-l-accent/60', tint: 'bg-accent-soft/25 dark:bg-accent-soft/45', dot: 'bg-accent' },
  { edge: 'border-l-info/60', tint: 'bg-info-soft/40 dark:bg-info-soft/50', dot: 'bg-info' },
  { edge: 'border-l-success/60', tint: 'bg-success-soft/35 dark:bg-success-soft/50', dot: 'bg-success' },
]
const COMPANY_TONE = { edge: 'border-l-highlight/70', tint: 'bg-highlight-soft/40 dark:bg-highlight-soft/50', dot: 'bg-highlight' }

function toneFor(key) {
  let hash = 0
  for (let index = 0; index < key.length; index += 1) {
    hash = (hash * 31 + key.charCodeAt(index)) % 1000003
  }
  return DEPARTMENT_TONES[hash % DEPARTMENT_TONES.length]
}

// Puts the designations into one group per department, company level first:
// [{ key, department, designations, employeeTotal, tone }]. The backend sends
// them sorted by name.
function groupByDepartment(designations) {
  const groups = []
  for (const designation of designations) {
    let key = 'company'
    if (designation.department) {
      key = designation.department.id
    }
    let group = groups.find((one) => one.key === key)
    if (!group) {
      group = {
        key: key,
        department: designation.department,
        designations: [],
        tone: designation.department ? toneFor(key) : COMPANY_TONE,
      }
      groups.push(group)
    }
    group.designations.push(designation)
  }
  groups.sort((a, b) => {
    if (a.key === 'company') return -1
    if (b.key === 'company') return 1
    return a.department.name.localeCompare(b.department.name)
  })
  // All employees in the block: shown in the department cell and used by the bars.
  for (const group of groups) {
    group.employeeTotal = group.designations.reduce((sum, one) => sum + one.employeeCount, 0)
  }
  return groups
}

// The number of employees that have one designation, as a coloured chip plus a
// bar that shows the share of the department's employees. The colours give the
// size away at a glance: grey none, teal 1–4, blue 5–9, green 10 or more.
// With employees it links to the list of exactly those employees.
function EmployeeCountCell({ designation, employeeTotal }) {
  const count = designation.employeeCount
  const share = employeeTotal > 0 ? Math.round((count / employeeTotal) * 100) : 0

  let chipClass = 'bg-muted text-muted-foreground ring-border/70'
  let barClass = 'bg-muted-foreground/40'
  if (count > 0 && count < 5) {
    chipClass = 'bg-accent-soft text-accent-soft-foreground ring-accent/25'
    barClass = 'bg-accent'
  } else if (count >= 5 && count < 10) {
    chipClass = 'bg-info-soft text-info ring-info/25'
    barClass = 'bg-info'
  } else if (count >= 10) {
    chipClass = 'bg-success-soft text-success ring-success/25'
    barClass = 'bg-success'
  }

  let countText = 'No employees'
  if (count === 1) {
    countText = 'employee'
  } else if (count > 1) {
    countText = 'employees'
  }

  const content = (
    <>
      <span className={cn('inline-flex min-w-8 justify-center rounded-md px-1.5 py-0.5 text-xs font-bold tabular-nums ring-1 ring-inset', chipClass)}>{count}</span>
      <span aria-hidden="true" className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-muted sm:block">
        <span className={cn('block h-full rounded-full', barClass)} style={{ width: share + '%' }} />
      </span>
      <span className={cn('text-[13px]', count === 0 ? 'text-muted-foreground' : 'font-medium text-accent group-hover:underline underline-offset-4')}>{countText}</span>
    </>
  )

  if (count === 0) {
    return <span className="inline-flex items-center gap-2.5">{content}</span>
  }
  return (
    <Link
      to={'/employees?designationId=' + designation.id}
      className="group inline-flex items-center gap-2.5"
      aria-label={'Show the employees with the designation ' + designation.name}
    >
      {content}
    </Link>
  )
}

// The department of a block, with its head and the size of the block.
//   head  the Department Head, null when there is none, undefined when not known
function DepartmentCell({ group, head }) {
  const department = group.department
  let headText = ''
  if (department) {
    if (head) {
      headText = 'Head: ' + fullName(head)
    } else if (head === null) {
      headText = 'No Department Head assigned'
    }
  }

  let countText = group.designations.length + ' designations'
  if (group.designations.length === 1) {
    countText = '1 designation'
  }
  let employeeText = group.employeeTotal + ' employees'
  if (group.employeeTotal === 1) {
    employeeText = '1 employee'
  }

  return (
    <div className="flex min-w-36 flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', group.tone.dot)} />
        {department ? (
          <Link to={'/departments?department=' + department.id} className="text-sm font-semibold hover:underline">
            {department.name}
          </Link>
        ) : (
          <span className="text-sm font-semibold">Company level</span>
        )}
      </div>
      {headText ? <p className="text-xs leading-snug text-muted-foreground">{headText}</p> : null}
      <p className="text-xs leading-snug text-muted-foreground tabular-nums">
        {countText} · {employeeText}
      </p>
    </div>
  )
}

// One designation row. The first row of a department also holds the department
// cell, which spans the whole block.
function DesignationRow({ designation, group, head, canManage, onEdit, onStatus, onDelete }) {
  const isFirstInGroup = group.designations[0] === designation

  return (
    <TableRow className={cn(!designation.isActive && 'bg-muted/30', isFirstInGroup && 'border-t-2 border-t-border')}>
      {isFirstInGroup ? (
        <TableCell
          rowSpan={group.designations.length}
          className={cn('hidden align-top whitespace-normal border-l-4 py-3.5 lg:table-cell', group.tone.edge, group.tone.tint)}
        >
          <DepartmentCell group={group} head={head} />
        </TableCell>
      ) : null}
      <TableCell className="whitespace-normal">
        <p className={cn('text-sm font-semibold', designation.isActive ? 'text-foreground' : 'text-muted-foreground')}>{designation.name}</p>
        {designation.description ? <p className="mt-0.5 max-w-md text-[13px] leading-snug text-muted-foreground">{designation.description}</p> : null}
        {/* Phones and tablets: the department is repeated here, because its column is hidden. */}
        <p className="mt-0.5 text-xs text-muted-foreground lg:hidden">
          {designation.department ? designation.department.name : 'Company level'}
        </p>
      </TableCell>
      <TableCell>
        <EmployeeCountCell designation={designation} employeeTotal={group.employeeTotal} />
      </TableCell>
      <TableCell>
        <ActiveBadge isActive={designation.isActive} />
      </TableCell>
      {canManage ? (
        <TableCell className="text-right">
          {/* Icon-only actions: the name and the tooltip say what each one does. */}
          <div className="flex justify-end gap-1">
            <Button variant="row" size="icon-sm" className="px-0" onClick={onEdit} aria-label={'Edit ' + designation.name} title="Edit">
              <PencilIcon aria-hidden="true" />
            </Button>
            <Button
              variant="row"
              size="icon-sm"
              className="px-0"
              onClick={onStatus}
              aria-label={(designation.isActive ? 'Deactivate ' : 'Activate ') + designation.name}
              title={designation.isActive ? 'Deactivate' : 'Activate'}
            >
              <PowerIcon aria-hidden="true" />
            </Button>
            <Button variant="row-danger" size="icon-sm" className="px-0" onClick={onDelete} aria-label={'Delete ' + designation.name} title="Delete">
              <Trash2Icon aria-hidden="true" />
            </Button>
          </div>
        </TableCell>
      ) : null}
    </TableRow>
  )
}

// One of the totals above the table.
function SummaryTile({ label, value, hint, icon: Icon, tone, className }) {
  return (
    <div className={cn('flex items-start gap-3 rounded-xl border border-border/90 bg-card px-4 py-3.5 shadow-[var(--shadow-card)]', className)}>
      <span aria-hidden="true" className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', tone)}>
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="font-display text-xl leading-none font-semibold tracking-[-0.02em] text-foreground tabular-nums">{value}</p>
        <p className="mt-1 text-small font-medium text-foreground">{label}</p>
        <p className="text-xs leading-snug text-muted-foreground">{hint}</p>
      </div>
    </div>
  )
}

// Three totals that answer "how many designations, and how many people?".
// They count the rows that are on screen (after the filters). Usually that is
// every designation; with more than 100 the hint says "On this page" instead of
// pretending to know the whole company.
function DesignationSummary({ items, total, filtered }) {
  let assigned = 0
  let withoutEmployees = 0
  for (const item of items) {
    assigned += item.employeeCount
    if (item.employeeCount === 0) {
      withoutEmployees += 1
    }
  }
  const pageScoped = total > items.length
  const scopeHint = pageScoped ? 'On this page' : 'Across these designations'

  return (
    <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
      <SummaryTile
        icon={Building2Icon}
        tone="bg-accent-soft text-accent-soft-foreground"
        label="Designations"
        value={total}
        hint={filtered ? 'Matching the filters' : 'In total'}
      />
      <SummaryTile icon={UsersIcon} tone="bg-success-soft text-success" label="Employees assigned" value={assigned} hint={scopeHint} />
      <SummaryTile
        icon={UserXIcon}
        tone="bg-warning-soft text-warning"
        label="Without employees"
        value={withoutEmployees}
        hint={scopeHint}
        className="col-span-2 sm:col-span-1"
      />
    </div>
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
        description="Every job position and how many employees have it, grouped by department."
        actions={addButton}
      />

      {designations.data && designations.data.items.length > 0 ? (
        <DesignationSummary items={designations.data.items} total={designations.data.meta.total} filtered={filtered} />
      ) : null}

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
                  <TableHead className="hidden lg:table-cell">Department</TableHead>
                  <TableHead>Designation</TableHead>
                  <TableHead>Employees assigned</TableHead>
                  <TableHead>Status</TableHead>
                  {canManage ? (
                    <TableHead className="text-right">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  ) : null}
                </TableRow>
              </TableHeader>
              <TableBody className={designations.isFetching ? 'opacity-60' : undefined}>
                {groupByDepartment(designations.data.items).map((group) => {
                  const head = findHead(group.department)
                  return (
                    <Fragment key={group.key}>
                      {group.designations.map((designation) => (
                        <DesignationRow
                          key={designation.id}
                          designation={designation}
                          group={group}
                          head={head}
                          canManage={canManage}
                          onEdit={() => setFormState({ open: true, designation: designation })}
                          onStatus={() => setStatusTarget(designation)}
                          onDelete={() => setDeleteTarget(designation)}
                        />
                      ))}
                    </Fragment>
                  )
                })}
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
