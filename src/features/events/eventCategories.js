// Event categories and the cover image address, shared by EventCover, EventCard
// and EventFormDialog (kept in a plain .js file so the .jsx files only export components).
import { BriefcaseBusinessIcon, CalendarCheckIcon, GraduationCapIcon, PartyPopperIcon, UsersRoundIcon } from 'lucide-react'
import { API_BASE_URL } from '@/api/baseApi'

// Each category: its label, its icon and the gradient colours of its picture
// (shown when an event has no cover image). The values match the backend's Event model.
export const EVENT_CATEGORIES = [
  { value: 'celebration', label: 'Celebration', icon: PartyPopperIcon, colours: 'from-rose-500 via-fuchsia-500 to-amber-400' },
  { value: 'annual', label: 'Annual event', icon: CalendarCheckIcon, colours: 'from-violet-600 via-indigo-500 to-sky-400' },
  { value: 'meeting', label: 'Meeting', icon: UsersRoundIcon, colours: 'from-sky-600 via-cyan-500 to-teal-400' },
  { value: 'training', label: 'Training', icon: GraduationCapIcon, colours: 'from-emerald-600 via-teal-500 to-lime-400' },
  { value: 'office', label: 'Office activity', icon: BriefcaseBusinessIcon, colours: 'from-slate-700 via-teal-700 to-cyan-500' },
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
