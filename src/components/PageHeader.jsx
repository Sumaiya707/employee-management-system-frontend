// Main purpose: Show the main page heading with optional description, badges, avatar, and actions.
import { useEffect } from 'react'
import { pageTitle } from '@/config/brand'

// The single primary page header for every main feature page: unified heading
// (the .page-title token), optional description and badges, and page actions.
// Also sets the browser tab title.
// documentTitle: browser tab text when it should differ from the heading.
// avatar: optional photo left of the title, with optional badges below
// (used by the Employee details page).
export function PageHeader({ title, documentTitle, description, actions, avatar, badges, children }) {
  const tabTitle = documentTitle || title
  // Keep the browser tab title in sync with the current page.
  useEffect(() => {
    document.title = pageTitle(tabTitle)
  }, [tabTitle])

  // The title, description and badges. The title is always first, so an
  // optional description never changes its vertical placement.
  const heading = (
    <>
      <h1 className="page-title">{title}</h1>
      {description ? <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">{description}</p> : null}
      {badges ? <div className="mt-3 flex flex-wrap items-center gap-2">{badges}</div> : null}
    </>
  )

  return (
    <div className="mb-5">
      {/* Optional content shown above the page heading. */}
      {children ? <div>{children}</div> : null}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          {avatar ? (
            // Photo on the left, the heading on the right.
            <div className="flex items-center gap-4">
              {avatar}
              <div className="min-w-0">{heading}</div>
            </div>
          ) : (
            heading
          )}
        </div>
        {/* Page actions sit on the right on larger screens. */}
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">{actions}</div> : null}
      </div>
    </div>
  )
}
