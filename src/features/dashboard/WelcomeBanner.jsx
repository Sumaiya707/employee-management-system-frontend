// The welcome band at the top of the dashboard (all four roles).
//
//   ┌──────────────────────────────────────────────────────────────┐
//   │ ▪ Dec 16, 2026 · HR                                          │
//   │ Good morning, Sumaiya                         [quick actions]│
//   │ What needs HR, and the company today.                        │
//   │ (job details line, for Employees and Department Heads)       │
//   └──────────────────────────────────────────────────────────────┘
//
// A soft petrol tint from the theme (no gradient, no picture). On phones the
// quick actions move under the text. It also sets the browser tab title,
// like PageHeader does on the other pages.
//   title          the greeting (the page's main heading)
//   documentTitle  the browser tab text, e.g. "Dashboard"
//   meta           small text above the title: the date and the role
//   summary        one short sentence under the title
//   details        optional extra line, e.g. the person's job details
//   actions        optional quick action buttons
import { useEffect, useId } from 'react'
import { pageTitle } from '@/config/brand'

export function WelcomeBanner({ title, documentTitle, meta, summary, details, actions }) {
  // A unique id links the band to its heading, so screen readers announce it.
  const titleId = useId()

  useEffect(() => {
    document.title = pageTitle(documentTitle)
  }, [documentTitle])

  return (
    <section
      aria-labelledby={titleId}
      className="mb-6 flex flex-col gap-5 rounded-lg border border-accent/20 bg-accent-soft px-5 py-5 sm:px-6 lg:flex-row lg:items-end lg:justify-between"
    >
      <div className="min-w-0">
        {/* The small square is the same mark as in the PeopleDesk logo. */}
        <p className="flex items-center gap-2 text-small text-accent-soft-foreground">
          <span aria-hidden="true" className="size-1.5 shrink-0 rounded-[1px] bg-accent" />
          {meta}
        </p>
        <h1 id={titleId} className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        {summary ? <p className="mt-1 text-sm text-muted-foreground">{summary}</p> : null}
        {details ? <div className="mt-3">{details}</div> : null}
      </div>
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </section>
  )
}
