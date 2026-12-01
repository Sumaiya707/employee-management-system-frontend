// A list of announcements as cards: title, "Important" badge, date and a short
// preview. "Read" opens a dialog with the full text. Used on the Announcements page
// (Employees) and on the Employee Dashboard ("Latest announcements").
import { useState } from 'react'
import { EmptyState } from '@/components/QueryState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatDate, fullName } from '@/lib/format'
import { cn } from '@/lib/utils'

// "Published 01 Dec 2026 by Nur Akter" (and "· Until 05 Dec 2026" when it expires).
function dateLine(announcement) {
  let text = 'Published ' + formatDate(announcement.publishDate)
  if (announcement.createdBy) {
    text = text + ' by ' + fullName(announcement.createdBy)
  }
  if (announcement.expiryDate) {
    text = text + ' · Until ' + formatDate(announcement.expiryDate)
  }
  return text
}

// The full announcement in a dialog. whitespace-pre-line keeps the typed line breaks.
export function AnnouncementDialog({ announcement, onOpenChange }) {
  return (
    <Dialog open={Boolean(announcement)} onOpenChange={onOpenChange}>
      <DialogContent>
        {announcement ? (
          <>
            <DialogHeader>
              <DialogTitle className="pr-6">{announcement.title}</DialogTitle>
              <DialogDescription>{dateLine(announcement)}</DialogDescription>
            </DialogHeader>
            <DialogBody className="flex flex-col gap-3">
              {announcement.isImportant ? (
                <Badge variant="danger" className="self-start">
                  Important
                </Badge>
              ) : null}
              <p className="text-sm whitespace-pre-line">{announcement.description}</p>
            </DialogBody>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

//   announcements  the announcements to show (already loaded by the page)
//   emptyText      shown when there are none
export function AnnouncementCards({ announcements, emptyText = 'There are no announcements right now.' }) {
  // The announcement open in the reading dialog, or null.
  const [reading, setReading] = useState(null)

  if (announcements.length === 0) {
    return <EmptyState title="No announcements" text={emptyText} className="py-8" />
  }

  return (
    <>
      <ul className="flex flex-col gap-3">
        {announcements.map((announcement) => (
          // Important announcements get a red border on the left.
          <li
            key={announcement.id}
            className={cn('rounded-md border p-4', announcement.isImportant ? 'border-l-4 border-l-danger' : '')}
          >
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-medium">{announcement.title}</p>
              {announcement.isImportant ? <Badge variant="danger">Important</Badge> : null}
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">{dateLine(announcement)}</p>
            {/* line-clamp-2: only the first two lines here; the dialog shows everything. */}
            <p className="mt-2 line-clamp-2 text-sm text-muted-foreground whitespace-pre-line">{announcement.description}</p>
            <Button variant="link" size="sm" className="mt-1" onClick={() => setReading(announcement)}>
              Read
            </Button>
          </li>
        ))}
      </ul>
      <AnnouncementDialog
        announcement={reading}
        onOpenChange={(open) => {
          if (!open) {
            setReading(null)
          }
        }}
      />
    </>
  )
}
