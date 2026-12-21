import { useEffect } from 'react'
import { pageTitle } from '@/config/brand'

// Page title, optional description and actions; also sets the browser tab title.
// documentTitle: browser tab text when it should differ from the heading.
// avatar: optional photo left of the title, with optional badges below
// (used by the Employee details page).
export function PageHeader({ title, documentTitle, description, actions, avatar, badges, children }) {
  const tabTitle = documentTitle || title
  useEffect(() => {
    document.title = pageTitle(tabTitle)
  }, [tabTitle])

  // The title, description and badges.
  const heading = (
    <>
      <h1 className="font-display text-[26px] leading-[1.1] font-semibold tracking-[-0.03em] text-foreground sm:text-[32px]">{title}</h1>
      {description ? <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">{description}</p> : null}
      {badges ? <div className="mt-3 flex flex-wrap items-center gap-2">{badges}</div> : null}
    </>
  )

  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {children}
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
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}
