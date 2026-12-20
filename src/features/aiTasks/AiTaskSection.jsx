// One section of the AI Tasks page: a plain heading (with an optional count and
// a one-line hint) above its content. Replaces a card-inside-a-card look.
//   id       anchor for the summary links (e.g. "pending-decisions")
//   title    the section heading
//   count    optional number shown next to the heading
//   hint     one short line under the heading
//   action   optional button on the right of the heading
export function AiTaskSection({ id, title, count, hint, action, children }) {
  return (
    <section id={id} aria-labelledby={id + '-title'} className="scroll-mt-20">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2 id={id + '-title'} className="flex items-center gap-2 text-base font-semibold text-foreground">
            {title}
            {count !== undefined && count !== null ? (
              <span className="min-w-6 rounded-md bg-muted px-1.5 py-0.5 text-center text-xs font-semibold text-muted-foreground tabular-nums">{count}</span>
            ) : null}
          </h2>
          {hint ? <p className="mt-0.5 text-[13px] text-muted-foreground">{hint}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}
