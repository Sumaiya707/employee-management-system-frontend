// One event as a gallery card: a large cover picture with the date and category
// on it, then the title, date, time, location, description and registration status.
//   canManage     HR / Super Admin: Edit, Registrations and Delete buttons
//   canRegister   the logged-in person has an employee record (Employees, and HR
//                 staff who have one): Register / Cancel registration
//   isPast        the event day is over: no registering any more
import { CalendarIcon, CheckIcon, Clock3Icon, MapPinIcon, PencilIcon, Trash2Icon, UsersIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { longDateText, MONTH_NAMES } from '@/lib/calendarDates'
import { normalizeError } from '@/lib/apiError'
import { EventCover } from './EventCover'
import { categoryInfo, coverAddress } from './eventCategories'
import { useCancelEventRegistrationMutation, useRegisterForEventMutation } from './eventsApi'

// Long descriptions are cut to three lines until "Show more" is clicked.
// 120 characters already fill three lines on a phone-width card.
const LONG_DESCRIPTION = 120

// "Registration open · 3 registered", "Registration closed · 1 registered" or "No registration needed".
// Only the number of people is shown, never who.
function RegistrationStatus({ event }) {
  if (!event.registrationEnabled && event.registeredCount === 0) {
    return <Badge variant="outline" dot>No registration needed</Badge>
  }
  return (
    <Badge variant={event.registrationEnabled ? 'success' : 'neutral'} dot>
      {event.registrationEnabled ? 'Registration open' : 'Registration closed'} · {event.registeredCount} registered
    </Badge>
  )
}

export function EventCard({ event, canManage, canRegister, isPast, onEdit, onDelete, onShowRegistrations }) {
  const [registerForEvent, registerState] = useRegisterForEventMutation()
  const [cancelRegistration, cancelState] = useCancelEventRegistrationMutation()
  const [expanded, setExpanded] = useState(false)
  const isWorking = registerState.isLoading || cancelState.isLoading

  async function toggleRegistration() {
    try {
      if (event.isRegistered) {
        await cancelRegistration(event.id).unwrap()
        toast.success('Your registration was cancelled')
      } else {
        await registerForEvent(event.id).unwrap()
        toast.success('You are registered for "' + event.title + '"')
      }
    } catch (error) {
      toast.error('Not saved', { description: normalizeError(error).message })
    }
  }

  // Register: open and not over. Cancel: registered and not over (also after it was closed).
  const showRegister = canRegister && !isPast && event.registrationEnabled && !event.isRegistered
  const showCancel = canRegister && !isPast && event.isRegistered

  const [year, month, day] = event.date.split('-')
  // Long = many characters, or more than three lines (the card shows three).
  const isLong = event.description.length > LONG_DESCRIPTION || event.description.split('\n').length > 3

  return (
    <article className="flex flex-col overflow-hidden rounded-lg border bg-card">
      <EventCover category={event.category} src={coverAddress(event)}>
        {/* The date as a small calendar sheet. */}
        <div className="absolute top-3 left-3 min-w-14 rounded-md border bg-card px-2 py-1 text-center">
          <div className="text-[10px] font-semibold text-accent">{MONTH_NAMES[Number(month) - 1].slice(0, 3)}</div>
          <div className="text-xl leading-6 font-bold tabular-nums">{Number(day)}</div>
          <div className="text-[10px] text-muted-foreground tabular-nums">{year}</div>
        </div>
        <span className="absolute top-3 right-3 rounded-md border bg-card px-2 py-0.5 text-xs font-medium">
          {categoryInfo(event.category).label}
        </span>
        {event.isRegistered ? (
          <span className="absolute bottom-3 left-3 flex items-center gap-1 rounded-md bg-success px-2 py-1 text-xs font-semibold text-white dark:text-black">
            <CheckIcon className="size-3.5" aria-hidden="true" />
            You are registered
          </span>
        ) : null}
      </EventCover>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <h2 className="text-base leading-snug font-semibold">{event.title}</h2>
        <ul className="flex flex-col gap-1.5 text-sm text-muted-foreground">
          <li className="flex items-center gap-2">
            <CalendarIcon className="size-4 shrink-0" aria-hidden="true" />
            {longDateText(event.date)}
          </li>
          <li className="flex items-center gap-2">
            <Clock3Icon className="size-4 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">
              {event.startTime}–{event.endTime}
            </span>
          </li>
          <li className="flex items-center gap-2">
            <MapPinIcon className="size-4 shrink-0" aria-hidden="true" />
            {event.location}
          </li>
        </ul>

        {/* whitespace-pre-line keeps the line breaks that were typed. */}
        <p className={expanded ? 'text-sm whitespace-pre-line' : 'line-clamp-3 text-sm whitespace-pre-line'}>{event.description}</p>
        {isLong ? (
          <Button variant="link" size="sm" className="self-start" onClick={() => setExpanded(!expanded)}>
            {expanded ? 'Show less' : 'Show more'}
          </Button>
        ) : null}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
          <RegistrationStatus event={event} />
          {showRegister || showCancel ? (
            <Button size="sm" variant={showCancel ? 'outline' : 'accent'} disabled={isWorking} onClick={toggleRegistration}>
              {showCancel ? 'Cancel registration' : 'Register'}
            </Button>
          ) : null}
        </div>

        {canManage ? (
          <div className="flex flex-wrap gap-1 border-t pt-3">
            <Button variant="row" size="icon-sm" className="px-0" onClick={() => onEdit(event)} aria-label={'Edit ' + event.title} title="Edit">
              <PencilIcon aria-hidden="true" />
            </Button>
            <Button
              variant="row"
              size="icon-sm"
              className="px-0"
              onClick={() => onShowRegistrations(event)}
              aria-label={'Show registrations for ' + event.title}
              title="Registrations"
            >
              <UsersIcon aria-hidden="true" />
            </Button>
            <Button variant="row-danger" size="icon-sm" className="px-0" onClick={() => onDelete(event)} aria-label={'Delete ' + event.title} title="Delete">
              <Trash2Icon aria-hidden="true" />
            </Button>
          </div>
        ) : null}
      </div>
    </article>
  )
}
