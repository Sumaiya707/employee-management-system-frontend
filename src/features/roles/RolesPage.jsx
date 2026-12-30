// Main purpose: List roles with filters and let permitted users create, view or toggle roles.
import { ChevronRightIcon, PlusIcon, PowerIcon } from 'lucide-react'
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
import { useListParams } from '@/hooks/useListParams'
import { normalizeError } from '@/lib/apiError'
import { useListRolesQuery, useSetRoleStatusMutation } from './rolesApi'
import { RoleTypeBadge } from './RoleTypeBadge'

const DEFAULTS = { search: '', status: '', sort: 'name' }

// The data scope as text: "Whole organisation" (all), "Department team tasks"
// (the Department Head role) or "Own records" (self).
function scopeText(role) {
  if (role.dataScope === 'all') {
    return 'Whole organisation'
  }
  if (role.dataScope === 'department') {
    return 'Department team tasks'
  }
  return 'Own records'
}

// One role; the row opens it. onStatus: undefined = no Activate / Deactivate button.
function RoleRow({ role, onStatus }) {
  // Build short summaries for permissions and assigned users.
  const permissionsText = role.isSuperAdmin ? 'All permissions' : role.permissions.length + ' permissions'
  const usersText = role.userCount + (role.userCount === 1 ? ' user' : ' users')

  return (
    <li className="flex items-center gap-2 pr-4 transition-colors hover:bg-muted/50 sm:pr-5">
      <Link
        to={'/roles/' + role.id}
        className="flex min-w-0 flex-1 flex-wrap items-center gap-x-6 gap-y-2 py-4 pl-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset sm:pl-5"
      >
        <span className="min-w-0 flex-1 basis-64">
          <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
            {role.name}
            {/* The Super Admin role already says so in its name. */}
            {role.isSuperAdmin ? null : <RoleTypeBadge role={role} />}
            {role.isActive ? null : <ActiveBadge isActive={false} />}
          </span>
          {role.description ? <span className="mt-0.5 block text-[13px] text-muted-foreground">{role.description}</span> : null}
        </span>
        <span className="w-52 text-sm">
          <span className="block">{scopeText(role)}</span>
          <span className="block text-[13px] text-muted-foreground">{permissionsText + ' · ' + usersText}</span>
        </span>
      </Link>
      {onStatus ? (
        <Button
          variant="row"
          size="icon-sm"
          className="px-0"
          onClick={onStatus}
          aria-label={(role.isActive ? 'Deactivate ' : 'Activate ') + role.name}
          title={role.isActive ? 'Deactivate' : 'Activate'}
        >
          <PowerIcon aria-hidden="true" />
        </Button>
      ) : null}
      <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </li>
  )
}

// List roles with search, status filter, pagination and status controls.
export default function RolesPage() {
  const { can } = useSession()
  const { params, setParam, clear } = useListParams(DEFAULTS)
  // Used as the search box key: "Clear filters" adds 1, which gives a fresh, empty box.
  const [searchResetCount, setSearchResetCount] = useState(0)
  // Load roles for the current filters and page.
  const roles = useListRolesQuery({ ...params, limit: 20 })
  const [setStatus, statusState] = useSetRoleStatusMutation()
  // Hold the role waiting for activation confirmation.
  const [statusTarget, setStatusTarget] = useState(null)
  const filtered = Boolean(params.search || params.status)

  // Title of the confirmation dialog, e.g. "Deactivate Senior HR?"
  let dialogTitle = ''
  if (statusTarget && statusTarget.isActive) {
    dialogTitle = 'Deactivate ' + statusTarget.name + '?'
  } else if (statusTarget) {
    dialogTitle = 'Activate ' + statusTarget.name + '?'
  }

  // Toggle the selected role's active status and show the result.
  async function confirmStatus() {
    try {
      const result = await setStatus({ id: statusTarget.id, isActive: !statusTarget.isActive }).unwrap()
      toast.success(result.message, result.data && result.data.affectedUsers ? { description: result.data.affectedUsers + ' user(s) affected.' } : undefined)
      setStatusTarget(null)
    } catch (error) {
      toast.error('Status not changed', { description: normalizeError(error).message })
    }
  }

  return (
    <>
      <PageHeader
        title="Roles & Permissions"
        description="What each role may do. Changes apply on each affected user's next request."
        actions={
          can('roles:manage') ? (
            <Button asChild>
              <Link to="/roles/new">
                <PlusIcon aria-hidden="true" />
                New role
              </Link>
            </Button>
          ) : null
        }
      />
      <Card>
        <ListToolbar
          showClear={filtered}
          onClear={() => {
            clear(['search', 'status'])
            setSearchResetCount((count) => count + 1)
          }}
        >
          <SearchBox key={searchResetCount} value={params.search} onChange={(value) => setParam('search', value)} placeholder="Search role name" label="Search roles" />
          <FilterSelect
            id="role-status"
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

        {roles.isLoading ? <LoadingRows /> : null}
        {roles.isError ? <ErrorState error={roles.error} onRetry={roles.refetch} /> : null}
        {roles.data && roles.data.items.length === 0 ? <EmptyState filtered={filtered} title="No matching roles" /> : null}
        {roles.data && roles.data.items.length > 0 ? (
          <div aria-busy={roles.isFetching}>
            <div className="flex items-center gap-2 border-b border-border bg-muted pr-4 pl-4 py-2.5 text-xs font-bold tracking-[0.06em] text-foreground uppercase sm:pr-5 sm:pl-5">
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-6 gap-y-2">
                <span className="min-w-0 flex-1 basis-64">Role</span>
                <span className="w-52">Scope &amp; users</span>
              </div>
              <span className={can('roles:manage') ? 'pr-6' : undefined}>Action</span>
            </div>
            <ul className={roles.isFetching ? 'divide-y opacity-60' : 'divide-y'}>
              {roles.data.items.map((role) => (
                <RoleRow key={role.id} role={role} onStatus={can('roles:manage') && !role.isSystem ? () => setStatusTarget(role) : undefined} />
              ))}
            </ul>
            <Pagination meta={roles.data.meta} onPageChange={(page) => setParam('page', page)} isFetching={roles.isFetching} />
          </div>
        ) : null}
      </Card>

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onOpenChange={(open) => !open && setStatusTarget(null)}
        title={dialogTitle}
        description={
          statusTarget && statusTarget.isActive
            ? 'Users with this role (' + statusTarget.userCount + ') are logged out on their next request and cannot log in. The role can no longer be assigned.'
            : 'Users with this role can log in again, and the role can be assigned.'
        }
        confirmText={statusTarget && statusTarget.isActive ? 'Deactivate' : 'Activate'}
        destructive={Boolean(statusTarget && statusTarget.isActive)}
        isWorking={statusState.isLoading}
        onConfirm={confirmStatus}
      />
    </>
  )
}
