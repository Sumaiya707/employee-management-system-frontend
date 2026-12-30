// Main purpose: Show a person's profile photo, or their initials when no photo is available.
import { useState } from 'react'
import { API_BASE_URL } from '@/api/baseApi'
import { initials } from '@/lib/format'
import { cn } from '@/lib/utils'

// A round avatar: the person's profile photo, or their initials when there is none.
//   person        { firstName, lastName } for the initials
//   photoPath     where the photo comes from, e.g. '/profile/photo' or '/employees/<id>/photo'
//   photoVersion  photoUpdatedAt from the backend; null or missing = no photo, show initials.
//                 It is added to the address (?v=...), so a replaced photo is loaded again
//                 instead of the browser showing the old one from its cache.
export function UserAvatar({ person, className, photoPath, photoVersion }) {
  // The address of a photo that could not be loaded; then the initials are shown instead.
  const [failedSrc, setFailedSrc] = useState(null)

  let src = null
  // Build the photo address with a version so a replaced photo reloads.
  if (photoPath && photoVersion) {
    src = API_BASE_URL + photoPath + '?v=' + encodeURIComponent(photoVersion)
  }

  // Show the photo when it exists and has not failed to load.
  if (src && src !== failedSrc) {
    return (
      <img
        src={src}
        alt=""
        aria-hidden="true"
        onError={() => setFailedSrc(src)}
        className={cn('size-8 shrink-0 rounded-full bg-accent-soft object-cover ring-2 ring-accent/15', className)}
      />
    )
  }

  // Fall back to the person's initials.
  return (
    <span
      aria-hidden="true"
      className={cn('flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent-soft-foreground ring-2 ring-accent/15', className)}
    >
      {initials(person)}
    </span>
  )
}
