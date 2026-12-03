// The large picture at the top of an event card (and the preview in the form).
//   - With a cover image: the uploaded photo (GET /api/events/:id/cover).
//   - Without one (or if it cannot be loaded): a colourful picture made from the
//     event's category: a gradient with a big icon. No image files are needed.
// The cover image is sent only through the API after the login check, like profile photos.
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { categoryInfo } from './eventCategories'

//   category  the event's category (picks the colourful picture)
//   src       the image to show, or null for the colourful picture
//   children  extra things on top of the picture (e.g. the date and category badges)
export function EventCover({ category, src, className, children }) {
  // The address of an image that could not be loaded; then the colourful picture is shown.
  const [failedSrc, setFailedSrc] = useState(null)
  const info = categoryInfo(category)
  const Icon = info.icon
  const showImage = src && src !== failedSrc

  return (
    <div className={cn('relative aspect-[16/9] w-full overflow-hidden bg-muted', className)}>
      {showImage ? (
        <img src={src} alt="" onError={() => setFailedSrc(src)} className="size-full object-cover" />
      ) : (
        <div className={cn('flex size-full items-center justify-center bg-gradient-to-br', info.colours)}>
          {/* Soft circles for depth, then the big category icon. */}
          <span className="absolute -top-10 -left-10 size-40 rounded-full bg-white/15" aria-hidden="true" />
          <span className="absolute -right-8 -bottom-12 size-48 rounded-full bg-white/10" aria-hidden="true" />
          <Icon className="relative size-16 text-white/90 drop-shadow" aria-hidden="true" />
        </div>
      )}
      {/* Slightly darker in dark mode, so the bright colours do not glare. */}
      <span className="pointer-events-none absolute inset-0 dark:bg-black/25" aria-hidden="true" />
      {children}
    </div>
  )
}
