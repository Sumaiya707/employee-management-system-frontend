// The large picture at the top of an event card (and the preview in the form).
//   - With a cover image: the uploaded photo (GET /api/events/:id/cover).
//   - Without one (or if it cannot be loaded): the icon of the event's category.
// The cover image is sent only through the API after the login check, like profile photos.
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { categoryInfo } from './eventCategories'

//   category  the event's category (picks the icon)
//   src       the image to show, or null for the icon
//   children  extra things on top of the picture (e.g. the date and category badges)
export function EventCover({ category, src, className, children }) {
  // The address of an image that could not be loaded; then the icon is shown.
  const [failedSrc, setFailedSrc] = useState(null)
  const info = categoryInfo(category)
  const Icon = info.icon
  const showImage = src && src !== failedSrc

  return (
    <div className={cn('relative aspect-[16/9] w-full overflow-hidden bg-muted', className)}>
      {showImage ? (
        <img src={src} alt="" onError={() => setFailedSrc(src)} className="size-full object-cover" />
      ) : (
        <div className="flex size-full items-center justify-center bg-accent-soft">
          <Icon className="size-14 text-accent-soft-foreground/60" strokeWidth={1.5} aria-hidden="true" />
        </div>
      )}
      {children}
    </div>
  )
}
