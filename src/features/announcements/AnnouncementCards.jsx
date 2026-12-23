// A list of announcements as cards: title, "Important" badge, date and a short
// preview. "Read" opens a dialog with the full text. Used on the Announcements page
// (Employees) and on the other dashboards ("Latest announcements").
// AnnouncementRows is the compact divided-list variant for the Employee Dashboard.
import { ChevronRightIcon } from 'lucide-react'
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
//   importantVariant  optional: badge variant for "Important" (default danger;
//                     the Employee Dashboard opts into warning/amber)
export function AnnouncementDialog({ announcement, onOpenChange, importantVariant = 'danger' }) {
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
                <Badge variant={importantVariant} className="self-start">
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

// Compact divided rows for the Employee Dashboard: the whole row opens the same
// reading dialog. Important announcements use the restrained amber highlight;
// there is no unread state in the backend.
//   announcements  the announcements to show (already loaded)
//   emptyText      shown when there are none
export function AnnouncementRows({ announcements, emptyText = 'There are no announcements right now.' }) {
  const [reading, setReading] = useState(null)

  if (announcements.length === 0) {
    return <EmptyState title="No announcements" text={emptyText} className="py-8" />
  }

  return (
    <>
      <ul className="-my-2 divide-y divide-[#C0B29E] dark:divide-border/70">
        {announcements.map((announcement) => (
          <li key={announcement.id}>
            <button
              type="button"
              onClick={() => setReading(announcement)}
              className="group flex w-full items-start justify-between gap-3 py-3 text-left transition-colors hover:bg-[#EAE1D1] focus-visible:bg-[#EAE1D1] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset dark:hover:bg-muted/40 dark:focus-visible:bg-muted/40"
            >
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="line-clamp-1 text-sm font-medium text-foreground">{announcement.title}</span>
                  {announcement.isImportant ? <Badge variant="warning">Important</Badge> : null}
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{dateLine(announcement)}</span>
                {/* line-clamp-2: only the first two lines here; the dialog shows everything. */}
                <span className="mt-1 line-clamp-2 block text-sm text-muted-foreground whitespace-pre-line">{announcement.description}</span>
              </span>
              <span className="mt-0.5 flex shrink-0 items-center gap-1 text-xs font-medium text-accent">
                Read
                <ChevronRightIcon className="size-3.5" aria-hidden="true" />
              </span>
            </button>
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
        importantVariant="warning"
      />
    </>
  )
}
