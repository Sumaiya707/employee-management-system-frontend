// Announcements page (GET /api/announcements).
//   HR and Super Admin (scope "all"): a table of every announcement with its state,
//     "New announcement", Edit (also publishes a draft) and Delete.
//   Employees: the live announcements as cards; "Read" shows the full text.
import { PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { FilterSelect, ListToolbar } from '@/components/ListToolbar'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableCellNote, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useSession } from '@/features/auth/useSession'
import { useListParams } from '@/hooks/useListParams'
import { normalizeError } from '@/lib/apiError'
import { formatDate, fullName } from '@/lib/format'
import { AnnouncementCards } from './AnnouncementCards'
import { AnnouncementFormDialog } from './AnnouncementFormDialog'
import { useDeleteAnnouncementMutation, useListAnnouncementsQuery } from './announcementsApi'

const DEFAULTS = { state: '' }

// How each state is shown to HR and the Super Admin.
//   Draft      saved, not shown to employees
//   Scheduled  published, but the publish date is still in the future
//   Live       shown to employees now
//   Expired    the expiry date has passed
const STATE_BADGES = {
  draft: { label: 'Draft', variant: 'neutral' },
  scheduled: { label: 'Scheduled', variant: 'warning' },
  live: { label: 'Live', variant: 'success' },
  expired: { label: 'Expired', variant: 'outline' },
}

// Employees: the live announcements as cards.
function EmployeeView() {
  const { params, setParam } = useListParams({})
  const announcements = useListAnnouncementsQuery({ page: params.page, limit: 10 })

  return (
    <>
      <PageHeader title="Announcements" description="Company news, notices and events." />
      <Card>
        <CardContent className="pt-5">
          {announcements.isLoading ? <LoadingRows /> : null}
          {announcements.isError ? <ErrorState error={announcements.error} onRetry={announcements.refetch} /> : null}
          {announcements.data ? <AnnouncementCards announcements={announcements.data.items} /> : null}
        </CardContent>
        {announcements.data && announcements.data.items.length > 0 ? (
          <Pagination meta={announcements.data.meta} onPageChange={(page) => setParam('page', page)} isFetching={announcements.isFetching} />
        ) : null}
      </Card>
    </>
  )
}

// HR and Super Admin: every announcement, with management actions.
function ManagerView() {
  const { params, setParam, clear } = useListParams(DEFAULTS)
  const announcements = useListAnnouncementsQuery({ ...params, limit: 15 })
  const [deleteAnnouncement, deleteState] = useDeleteAnnouncementMutation()

  // The create / edit dialog: { open, announcement } (announcement null = new).
  const [formState, setFormState] = useState({ open: false, announcement: null })
  // The announcement waiting for the delete confirmation, or null.
  const [deleteTarget, setDeleteTarget] = useState(null)

  async function confirmDelete() {
    try {
      await deleteAnnouncement(deleteTarget.id).unwrap()
      toast.success('Announcement deleted')
      setDeleteTarget(null)
    } catch (error) {
      toast.error('Announcement not deleted', { description: normalizeError(error).message })
    }
  }

  return (
    <>
      <PageHeader
        title="Announcements"
        description="Share company news with every employee. Drafts and scheduled announcements are not shown to employees yet."
        actions={
          <Button onClick={() => setFormState({ open: true, announcement: null })}>
            <PlusIcon aria-hidden="true" />
            New announcement
          </Button>
        }
      />
      <Card>
        <ListToolbar onClear={() => clear(['state'])} showClear={Boolean(params.state)}>
          <FilterSelect
            id="announcement-state"
            label="State"
            value={params.state}
            onChange={(value) => setParam('state', value)}
            options={[
              { value: '', label: 'All states' },
              { value: 'draft', label: 'Draft' },
              { value: 'scheduled', label: 'Scheduled' },
              { value: 'live', label: 'Live' },
              { value: 'expired', label: 'Expired' },
            ]}
          />
        </ListToolbar>

        {announcements.isLoading ? <LoadingRows /> : null}
        {announcements.isError ? <ErrorState error={announcements.error} onRetry={announcements.refetch} /> : null}
        {announcements.data && announcements.data.items.length === 0 ? (
          <EmptyState
            filtered={Boolean(params.state)}
            title={params.state ? 'No matching announcements' : 'No announcements yet'}
            text={params.state ? 'Try another state or clear the filter.' : 'Create the first announcement for your employees.'}
          />
        ) : null}
        {announcements.data && announcements.data.items.length > 0 ? (
          <div aria-busy={announcements.isFetching}>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Title</TableHead>
                  <TableHead>State</TableHead>
                  {/* Below 1024px the dates and author move under the title. */}
                  <TableHead className="hidden lg:table-cell">Publish date</TableHead>
                  <TableHead className="hidden lg:table-cell">Expires</TableHead>
                  <TableHead className="hidden lg:table-cell">Created by</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className={announcements.isFetching ? 'opacity-60' : undefined}>
                {announcements.data.items.map((announcement) => (
                  <TableRow key={announcement.id}>
                    <TableCell className="max-w-sm whitespace-normal">
                      <span className="font-medium">{announcement.title}</span>
                      {announcement.isImportant ? (
                        <Badge variant="danger" className="ml-2">
                          Important
                        </Badge>
                      ) : null}
                      {/* Phones and tablets: publish date, expiry and author. */}
                      <TableCellNote>
                        {'Published ' + formatDate(announcement.publishDate) + ' · Expires ' + (announcement.expiryDate ? formatDate(announcement.expiryDate) : 'never') + ' · By ' + fullName(announcement.createdBy)}
                      </TableCellNote>
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATE_BADGES[announcement.state].variant} dot>{STATE_BADGES[announcement.state].label}</Badge>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell whitespace-nowrap">{formatDate(announcement.publishDate)}</TableCell>
                    <TableCell className="hidden lg:table-cell whitespace-nowrap">{announcement.expiryDate ? formatDate(announcement.expiryDate) : 'Never'}</TableCell>
                    <TableCell className="hidden lg:table-cell">{fullName(announcement.createdBy)}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button variant="row" size="sm" onClick={() => setFormState({ open: true, announcement: announcement })}>
                          <PencilIcon aria-hidden="true" />
                          <span className="sr-only lg:not-sr-only">Edit</span>
                        </Button>
                        <Button variant="row-danger" size="sm" onClick={() => setDeleteTarget(announcement)}>
                          <Trash2Icon aria-hidden="true" />
                          <span className="sr-only lg:not-sr-only">Delete</span>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination meta={announcements.data.meta} onPageChange={(page) => setParam('page', page)} isFetching={announcements.isFetching} />
          </div>
        ) : null}
      </Card>

      <AnnouncementFormDialog
        open={formState.open}
        announcement={formState.announcement}
        onOpenChange={(open) => {
          if (!open) {
            setFormState({ open: false, announcement: null })
          }
        }}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null)
          }
        }}
        title={deleteTarget ? 'Delete "' + deleteTarget.title + '"?' : ''}
        description="The announcement is removed permanently. This cannot be undone."
        confirmText="Delete"
        destructive
        isWorking={deleteState.isLoading}
        onConfirm={confirmDelete}
      />
    </>
  )
}

export default function AnnouncementsPage() {
  const { scope } = useSession()
  // The backend decides what each user may see and do; this only picks the layout.
  if (scope === 'all') {
    return <ManagerView />
  }
  return <EmployeeView />
}
