// Company Events page (GET /api/events): a gallery of event cards with large
// cover pictures, Upcoming or Past. One column on phones, two on tablets, three
// on wide screens.
//   Everyone: sees every event and how many people registered (never who).
//   Anyone with their own employee record (Employees, and HR staff who have one):
//     Register / Cancel registration on cards with open registration.
//   HR and Super Admin (scope "all"), with or without an employee record:
//     "New event", and Edit, Registrations and Delete on every card.
import { PlusIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { FilterSelect } from '@/components/ListToolbar'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { SegmentedTabs } from '@/components/ui/tabs'
import { useSession } from '@/features/auth/useSession'
import { useOwnEmployee } from '@/features/profile/useOwnEmployee'
import { useListParams } from '@/hooks/useListParams'
import { normalizeError } from '@/lib/apiError'
import { EventCard } from './EventCard'
import { EventFormDialog } from './EventFormDialog'
import { EventRegistrationsDialog } from './EventRegistrationsDialog'
import { EVENT_CATEGORIES } from './eventCategories'
import { useDeleteEventMutation, useListEventsQuery } from './eventsApi'

const DEFAULTS = { period: 'upcoming', category: '' }

// The Upcoming / Past tabs above the events.
const PERIOD_TABS = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
]

export default function EventsPage() {
  const { scope } = useSession()
  // The backend decides what each user may do; this only shows the matching buttons.
  const canManage = scope === 'all'
  const own = useOwnEmployee()
  const canRegister = Boolean(own.employee)

  const { params, setParam } = useListParams(DEFAULTS)
  const events = useListEventsQuery({ ...params, limit: 12 })
  const isPast = params.period === 'past'
  const [deleteEvent, deleteState] = useDeleteEventMutation()

  // The create / edit dialog: { open, event } (event null = new).
  const [formState, setFormState] = useState({ open: false, event: null })
  // The event whose registrations are shown, or null.
  const [registrationsOf, setRegistrationsOf] = useState(null)
  // The event waiting for the delete confirmation, or null.
  const [deleteTarget, setDeleteTarget] = useState(null)

  async function confirmDelete() {
    try {
      await deleteEvent(deleteTarget.id).unwrap()
      toast.success('Event deleted')
      setDeleteTarget(null)
    } catch (error) {
      toast.error('Event not deleted', { description: normalizeError(error).message })
    }
  }

  let emptyTitle = isPast ? 'No past events' : 'No upcoming events'
  let emptyText = 'Company events will be shown here.'
  if (canManage && !isPast) {
    emptyText = 'Create the first company event.'
  }
  // A category is chosen but none of its events are in this tab.
  if (params.category) {
    emptyTitle = 'No matching events'
    emptyText = 'Try another category.'
  }

  return (
    <>
      <PageHeader
        title="Company Events"
        description={
          canManage
            ? 'Plan company events. Every employee sees them here and in their My Schedule calendar.'
            : 'Celebrations, meetings, trainings and more. Register when registration is open.'
        }
        actions={
          canManage ? (
            <Button onClick={() => setFormState({ open: true, event: null })}>
              <PlusIcon aria-hidden="true" />
              New event
            </Button>
          ) : null
        }
      />

      {/* Tabs choose Upcoming or Past events; the list can also show one category only. */}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <SegmentedTabs label="Which events" options={PERIOD_TABS} value={params.period} onChange={(value) => setParam('period', value)} />
        <FilterSelect
          id="event-category"
          label="Category"
          value={params.category}
          onChange={(value) => setParam('category', value)}
          options={[{ value: '', label: 'All categories' }, ...EVENT_CATEGORIES]}
        />
      </div>

      {events.isLoading ? <LoadingRows /> : null}
      {events.isError ? <ErrorState error={events.error} onRetry={events.refetch} /> : null}
      {events.data && events.data.items.length === 0 ? (
        <Card>
          <EmptyState filtered={Boolean(params.category)} title={emptyTitle} text={emptyText} />
        </Card>
      ) : null}

      {events.data && events.data.items.length > 0 ? (
        <>
          <div className={events.isFetching ? 'grid gap-5 opacity-60 sm:grid-cols-2 xl:grid-cols-3' : 'grid gap-5 sm:grid-cols-2 xl:grid-cols-3'} aria-busy={events.isFetching}>
            {events.data.items.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                canManage={canManage}
                canRegister={canRegister}
                isPast={isPast}
                onEdit={(chosen) => setFormState({ open: true, event: chosen })}
                onDelete={setDeleteTarget}
                onShowRegistrations={setRegistrationsOf}
              />
            ))}
          </div>
          {events.data.meta.totalPages > 1 ? (
            <Card className="mt-5">
              <Pagination meta={events.data.meta} onPageChange={(page) => setParam('page', page)} isFetching={events.isFetching} />
            </Card>
          ) : null}
        </>
      ) : null}

      {canManage ? (
        <>
          <EventFormDialog
            open={formState.open}
            event={formState.event}
            onOpenChange={(open) => {
              if (!open) {
                setFormState({ open: false, event: null })
              }
            }}
          />
          <EventRegistrationsDialog
            event={registrationsOf}
            onOpenChange={(open) => {
              if (!open) {
                setRegistrationsOf(null)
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
            description="The event, its cover image and its registrations are removed permanently. This cannot be undone."
            confirmText="Delete"
            destructive
            isWorking={deleteState.isLoading}
            onConfirm={confirmDelete}
          />
        </>
      ) : null}
    </>
  )
}
