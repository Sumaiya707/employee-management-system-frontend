// Event categories and the cover image address, shared by EventCover, EventCard
// and EventFormDialog (kept in a plain .js file so the .jsx files only export components).
import { BriefcaseBusinessIcon, CalendarCheckIcon, GraduationCapIcon, PartyPopperIcon, UsersRoundIcon } from 'lucide-react'
import { API_BASE_URL } from '@/api/baseApi'

// Each category: its label and its icon (shown when an event has no cover image). The values match the backend's Event model.
export const EVENT_CATEGORIES = [
  { value: 'celebration', label: 'Celebration', icon: PartyPopperIcon },
  { value: 'annual', label: 'Annual event', icon: CalendarCheckIcon },
  { value: 'meeting', label: 'Meeting', icon: UsersRoundIcon },
  { value: 'training', label: 'Training', icon: GraduationCapIcon },
  { value: 'office', label: 'Office activity', icon: BriefcaseBusinessIcon },
]

// The category entry for a value ("office" when unknown).
export function categoryInfo(value) {
  const found = EVENT_CATEGORIES.find((category) => category.value === value)
  return found || EVENT_CATEGORIES[EVENT_CATEGORIES.length - 1]
}

// The address of an event's cover image, or null when it has none.
// ?v=<coverUpdatedAt> makes the browser load a replaced cover again.
export function coverAddress(event) {
  if (!event || !event.id || !event.coverUpdatedAt) {
    return null
  }
  return API_BASE_URL + '/events/' + event.id + '/cover?v=' + encodeURIComponent(event.coverUpdatedAt)
}
