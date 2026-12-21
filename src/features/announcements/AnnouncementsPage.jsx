// Announcements page (GET /api/announcements).
//   HR and Super Admin (scope "all"): every announcement with its state,
//     "New announcement", Edit (also publishes a draft) and Delete.
//   Employees: the live announcements. The title opens the full text.
import { PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { SegmentedTabs } from '@/components/ui/tabs'
import { useSession } from '@/features/auth/useSession'
import { useListParams } from '@/hooks/useListParams'
import { normalizeError } from '@/lib/apiError'
import { formatDate, fullName } from '@/lib/format'
import { AnnouncementDialog } from './AnnouncementCards'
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

// The tabs above the list of HR and the Super Admin.
const STATE_TABS = [
  { value: '', label: 'All' },
  { value: 'live', label: 'Live' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'draft', label: 'Drafts' },
  { value: 'expired', label: 'Expired' },
]

// "10 Dec 2026 · Until 16 Dec 2026 · By Nur Akter"
function dateLine(announcement) {
  let text = formatDate(announcement.publishDate)
  if (announcement.expiryDate) {
    text = text + ' · Until ' + formatDate(announcement.expiryDate)
  }
  if (announcement.createdBy) {
    text = text + ' · By ' + fullName(announcement.createdBy)
  }
  return text
}

// One announcement: date, title and the first lines. The title opens the full text.
//   badge, actions   only for HR and the Super Admin
function AnnouncementRow({ announcement, onRead, badge, actions }) {
  return (
    <li className="flex flex-wrap items-start gap-x-6 gap-y-2 px-4 py-4 sm:px-5">
      <div className="min-w-0 flex-1 basis-72">
        <p className="text-[13px] text-muted-foreground">{dateLine(announcement)}</p>
        <h2 className="mt-1 flex flex-wrap items-center gap-2 text-[15px] font-semibold">
          <button type="button" onClick={onRead} className="rounded-sm text-left hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            {announcement.title}
          </button>
          {announcement.isImportant ? <Badge variant="danger">Important</Badge> : null}
          {badge}
        </h2>
        <p className="mt-1 line-clamp-2 max-w-3xl text-sm whitespace-pre-line text-muted-foreground">{announcement.description}</p>
      </div>
      <div className="flex gap-1">{actions}</div>
    </li>
  )
}

// Employees: the live announcements.
function EmployeeView() {
  const { params, setParam } = useListParams({})
  const announcements = useListAnnouncementsQuery({ page: params.page, limit: 10 })
  // The announcement open in the reading dialog, or null.
  const [reading, setReading] = useState(null)

  return (
    <>
      <PageHeader title="Announcements" description="Company news and notices. Open one to read all of it." />
      <Card>
        {announcements.isLoading ? <LoadingRows /> : null}
        {announcements.isError ? <ErrorState error={announcements.error} onRetry={announcements.refetch} /> : null}
        {announcements.data && announcements.data.items.length === 0 ? <EmptyState title="No announcements" text="There are no announcements right now." /> : null}
        {announcements.data ? (
          <>
            <div className="border-b border-border bg-muted px-4 py-2.5 text-xs font-bold tracking-[0.06em] text-foreground uppercase sm:px-5">Announcement</div>
            <ul className="divide-y">
              {announcements.data.items.map((announcement) => (
                <AnnouncementRow key={announcement.id} announcement={announcement} onRead={() => setReading(announcement)} />
              ))}
            </ul>
          </>
        ) : null}
        {announcements.data && announcements.data.items.length > 0 ? (
          <Pagination meta={announcements.data.meta} onPageChange={(page) => setParam('page', page)} isFetching={announcements.isFetching} />
        ) : null}
      </Card>
      <AnnouncementDialog announcement={reading} onOpenChange={() => setReading(null)} />
    </>
  )
}

// HR and Super Admin: every announcement, with management actions.
function ManagerView() {
  const { params, setParam } = useListParams(DEFAULTS)
  const announcements = useListAnnouncementsQuery({ ...params, limit: 15 })
  const [deleteAnnouncement, deleteState] = useDeleteAnnouncementMutation()

  // The create / edit dialog: { open, announcement } (announcement null = new).
  const [formState, setFormState] = useState({ open: false, announcement: null })
  // The announcement waiting for the delete confirmation, or null.
  const [deleteTarget, setDeleteTarget] = useState(null)
  // The announcement open in the reading dialog, or null.
  const [reading, setReading] = useState(null)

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
        <div className="border-b p-4">
          <SegmentedTabs label="Which announcements" options={STATE_TABS} value={params.state} onChange={(value) => setParam('state', value)} />
        </div>

        {announcements.isLoading ? <LoadingRows /> : null}
        {announcements.isError ? <ErrorState error={announcements.error} onRetry={announcements.refetch} /> : null}
        {announcements.data && announcements.data.items.length === 0 ? (
          <EmptyState
            filtered={Boolean(params.state)}
            title={params.state ? 'No matching announcements' : 'No announcements yet'}
            text={params.state ? 'Nothing here right now. Choose All to see every announcement.' : 'Create the first announcement for your employees.'}
          />
        ) : null}
        {announcements.data && announcements.data.items.length > 0 ? (
          <div aria-busy={announcements.isFetching}>
            <div className="flex items-center justify-between gap-x-6 border-b border-border bg-muted px-4 py-2.5 text-xs font-bold tracking-[0.06em] text-foreground uppercase sm:px-5">
              <span className="min-w-0 flex-1 basis-72">Announcement</span>
              <span className="w-[4.25rem] text-right">Action</span>
            </div>
            <ul className={announcements.isFetching ? 'divide-y opacity-60' : 'divide-y'}>
              {announcements.data.items.map((announcement) => (
                <AnnouncementRow
                  key={announcement.id}
                  announcement={announcement}
                  onRead={() => setReading(announcement)}
                  badge={
                    <Badge variant={STATE_BADGES[announcement.state].variant} dot>
                      {STATE_BADGES[announcement.state].label}
                    </Badge>
                  }
                  actions={
                    <>
                      <Button
                        variant="row"
                        size="icon-sm"
                        className="px-0"
                        onClick={() => setFormState({ open: true, announcement: announcement })}
                        aria-label={'Edit ' + announcement.title}
                        title="Edit"
                      >
                        <PencilIcon aria-hidden="true" />
                      </Button>
                      <Button
                        variant="row-danger"
                        size="icon-sm"
                        className="px-0"
                        onClick={() => setDeleteTarget(announcement)}
                        aria-label={'Delete ' + announcement.title}
                        title="Delete"
                      >
                        <Trash2Icon aria-hidden="true" />
                      </Button>
                    </>
                  }
                />
              ))}
            </ul>
            <Pagination meta={announcements.data.meta} onPageChange={(page) => setParam('page', page)} isFetching={announcements.isFetching} />
          </div>
        ) : null}
      </Card>

      <AnnouncementDialog announcement={reading} onOpenChange={() => setReading(null)} />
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
