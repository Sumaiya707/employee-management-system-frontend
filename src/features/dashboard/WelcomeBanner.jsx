// The compact welcome header at the top of the dashboard (all four roles).
//
//   Good morning, Sumaiya                        [quick actions]
//   Dec 16, 2026 · HR
//
// A plain single-row header (no panel, summary or job details). On phones the
// quick actions move under the greeting. It also sets the browser tab title,
// like PageHeader does on the other pages.
//   title          the greeting (the page's main heading)
//   documentTitle  the browser tab text, e.g. "Dashboard"
//   meta           small text under the title: the date and the role/designation
//   actions        optional quick action buttons
import { useEffect, useId } from 'react'
import { pageTitle } from '@/config/brand'

export function WelcomeBanner({ title, documentTitle, meta, actions }) {
  // A unique id links the header to its heading, so screen readers announce it.
  const titleId = useId()

  useEffect(() => {
    document.title = pageTitle(documentTitle)
  }, [documentTitle])

  return (
    <section
      aria-labelledby={titleId}
      className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between"
    >
      <div className="min-w-0">
        <h1 id={titleId} className="text-lg leading-snug font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        {meta ? <p className="mt-0.5 text-small text-muted-foreground">{meta}</p> : null}
      </div>
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </section>
  )
}
