// The header of the task pages: the title with a short description on the left,
// the page actions (storage status, Create task) on the right. On phones the
// actions move under the title. Also sets the browser tab title.
import { useEffect } from 'react'
import { pageTitle } from '@/config/brand'

export function TaskPageHeader({ title, description, actions }) {
  useEffect(() => {
    document.title = pageTitle(title)
  }, [title])

  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
        <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">{actions}</div> : null}
    </header>
  )
}
