// Who registered for an event (GET /api/events/:id/registrations).
// Only HR and the Super Admin open this dialog; the backend refuses everyone else.
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate, formatDateTime, fullName } from '@/lib/format'
import { useListEventRegistrationsQuery } from './eventsApi'

function RegistrationList({ event }) {
  const result = useListEventRegistrationsQuery(event.id)

  if (result.isLoading) {
    return <LoadingRows />
  }
  if (result.isError) {
    return <ErrorState error={result.error} onRetry={result.refetch} />
  }
  const registrations = result.data.registrations
  if (registrations.length === 0) {
    return <EmptyState title="Nobody has registered yet" />
  }
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead>Code</TableHead>
          <TableHead>Name</TableHead>
          <TableHead>Registered</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {registrations.map((registration) => (
          <TableRow key={registration.employeeCode}>
            <TableCell className="tabular-nums">{registration.employeeCode}</TableCell>
            <TableCell>{fullName(registration)}</TableCell>
            <TableCell className="whitespace-nowrap">{formatDateTime(registration.registeredAt)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

// event: the event whose registrations are shown, or null (closed).
export function EventRegistrationsDialog({ event, onOpenChange }) {
  return (
    <Dialog open={Boolean(event)} onOpenChange={onOpenChange}>
      <DialogContent>
        {event ? (
          <>
            <DialogHeader>
              <DialogTitle className="pr-6">Registrations: {event.title}</DialogTitle>
              <DialogDescription>
                {formatDate(event.date)} · {event.registeredCount} registered
              </DialogDescription>
            </DialogHeader>
            <DialogBody>
              <RegistrationList event={event} />
            </DialogBody>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
